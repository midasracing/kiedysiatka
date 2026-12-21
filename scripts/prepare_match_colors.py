"""Prepare original-colour club artwork and accent palettes outside the app."""
import colorsys
import hashlib
import io
import json
import re
import time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src/clubMatchColors.json"
HOSTS = {"www.tauronliga.pl", "www.tauron1liga.pl", "assets.volleystation.com",
         "images.volleyballworld.com", "www.svleague.jp"}
LEAGUES = {"men": "tauron", "first": "tauron1liga", "second": "2liga",
           "pomorska": "pomorska3liga", "italy": "italy", "japan": "japan"}
# Deliberate visual accent choices for the ZAKSA–Skra reference match.
OVERRIDES = {("men", "21"): "#245cae", ("men", "61"): "#e5b900"}

def accent(image):
    small = image.copy()
    small.thumbnail((100, 100), Image.Resampling.LANCZOS)
    bins = [0.0] * 24
    for r, g, b, alpha in small.getdata():
        if alpha < 160:
            continue
        hue, sat, value = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if sat < .24 or value < .13:
            continue
        bins[int(hue * 24) % 24] += (sat ** 1.5) * value * alpha / 255
    if sum(bins) < 3:
        return "#45454b"
    best = max(range(24), key=lambda i: bins[i])
    r, g, b = colorsys.hsv_to_rgb((best + .5) / 24, .81, .78)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))

def prepare(item):
    league, team, old = item
    ident, url = str(team["id"]), team.get("logo", "")
    try:
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", ident):
            raise ValueError("invalid club ID")
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.hostname not in HOSTS:
            raise ValueError("unsupported source")
        target = ROOT / "public/logos-color" / league
        if old.get("source") == url and old.get("file") and (target / old["file"]).is_file():
            return league, ident, old
        time.sleep(.25)
        with urlopen(Request(url, headers={"User-Agent": "KiedySiatka/1.0", "Accept": "image/*"}), timeout=15) as response:
            payload = response.read(8 * 1024 * 1024 + 1)
        if len(payload) > 8 * 1024 * 1024:
            raise ValueError("oversized image")
        with Image.open(io.BytesIO(payload)) as source:
            image = ImageOps.exif_transpose(source).convert("RGBA")
        if min(image.size) < 16:
            raise ValueError("invalid image dimensions")
        color = OVERRIDES.get((league, ident), accent(image))
        image.thumbnail((400, 400), Image.Resampling.LANCZOS)
        output = io.BytesIO()
        image.save(output, format="PNG", optimize=True)
        content = output.getvalue()
        filename = ident + "-" + hashlib.sha256(content).hexdigest()[:10] + ".png"
        target.mkdir(parents=True, exist_ok=True)
        (target / filename).write_bytes(content)
        print(f"{league} {team['name']}: {image.width}x{image.height}, {color}", flush=True)
        return league, ident, {"file": filename, "source": url, "color": color}
    except Exception as error:
        print(f"WARNING {league} {team.get('name')}: {error}", flush=True)
        return league, ident, old

def main():
    old = json.loads(CATALOG.read_text())
    items = []
    for league, filename in LEAGUES.items():
        data = json.loads((ROOT / "data" / (filename + ".json")).read_text())
        teams = [t for g in data.get("groups", []) for t in g.get("teams", [])] if league == "second" else data.get("teams", [])
        seen = set()
        for team in teams:
            if team.get("id") is None or str(team["id"]) in seen:
                continue
            seen.add(str(team["id"]))
            items.append((league, team, old.get(league, {}).get(str(team["id"]), {})))
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = list(executor.map(prepare, items))
    catalog = {league: {} for league in LEAGUES}
    for league, ident, entry in results:
        if entry:
            catalog[league][ident] = entry
    CATALOG.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    for league, entries in catalog.items():
        print(f"SUMMARY {league}: {sum(bool(v.get('file')) for v in entries.values())} colour assets")
if __name__ == "__main__":
    main()
