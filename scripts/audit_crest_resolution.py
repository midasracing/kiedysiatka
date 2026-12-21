"""Read-only audit of current club crest URLs and candidate high-res sources."""
import io
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "diagnostics" / "artifacts" / "crest-resolution.json"
MAX_BYTES = 8 * 1024 * 1024
HOSTS = {"www.tauronliga.pl", "www.tauron1liga.pl",
         "assets.volleystation.com", "images.volleyballworld.com", "www.svleague.jp"}

def probe(url):
    try:
        if urlsplit(url).scheme != "https" or urlsplit(url).hostname not in HOSTS:
            raise ValueError("unapproved source")
        request = Request(url, headers={"User-Agent": "KiedySiatka-CrestAudit/1.0", "Accept": "image/*"})
        with urlopen(request, timeout=12) as response:
            payload = response.read(MAX_BYTES + 1)
        if len(payload) > MAX_BYTES:
            raise ValueError("image too large")
        with Image.open(io.BytesIO(payload)) as image:
            image.verify()
        with Image.open(io.BytesIO(payload)) as image:
            return {"url": url, "width": image.width, "height": image.height,
                    "format": image.format, "bytes": len(payload)}
    except Exception as error:
        return {"url": url, "error": str(error)[:200]}

def candidates(url):
    if re.search(r"/scalecrop=\d+x\d+/", url):
        yield re.sub(r"/scalecrop=\d+x\d+/", "/scalecrop=400x400/", url)
        yield re.sub(r"/scalecrop=\d+x\d+/", "/", url)
    if "/f_auto/t_clublogo/" in url:
        yield url.replace("/f_auto/t_clublogo/", "/f_png/")
        yield url.replace("/f_auto/t_clublogo/", "/f_png,w_400,h_400,c_fit/")

def audit(item):
    league, name, url = item
    original = probe(url)
    alternatives = []
    if min(original.get("width", 0), original.get("height", 0)) < 320:
        for candidate in candidates(url):
            time.sleep(0.25)
            alternatives.append(probe(candidate))
    result = {"league": league, "team": name, "current": original, "alternatives": alternatives}
    time.sleep(0.25)
    return result

def main():
    items = []
    for path in sorted((ROOT / "data").glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        teams = data.get("teams") or [team for group in data.get("groups", []) for team in group.get("teams", [])]
        for team in teams:
            if team.get("logo"):
                items.append((path.stem, team["name"], team["logo"]))
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = list(executor.map(audit, items))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    for result in results:
        def size(probe):
            return f'{probe["width"]}x{probe["height"]} {probe["format"]}' if "width" in probe else probe["error"]
        print(f'{result["league"]} | {result["team"]} | {size(result["current"])} | ' +
              ' | '.join(size(probe) for probe in result["alternatives"]))
    for league in sorted({item[0] for item in items}):
        rows = [r for r in results if r["league"] == league]
        good = sum(min(r["current"].get("width", 0), r["current"].get("height", 0)) >= 320 for r in rows)
        upgrades = sum(any(min(p.get("width", 0), p.get("height", 0)) >= 320 for p in r["alternatives"]) for r in rows)
        failures = sum("error" in r["current"] for r in rows)
        print(f"SUMMARY {league}: {len(rows)} crests, {good} current >=320px, {upgrades} candidate >=320px, {failures} current errors")

if __name__ == "__main__":
    main()
