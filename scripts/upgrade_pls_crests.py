"""Find real 300px crest URLs in official club profiles; never guess URL hashes.
Verify each image before replacing only the corresponding crest fields.
"""
import io
import json
import time
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor

from bs4 import BeautifulSoup
from PIL import Image

from feed_io import atomic_json
from pls_crest_urls import crest_asset, is_hd, preserve_match_crests

ROOT = Path(__file__).resolve().parents[1]
# Hashes observed in official profile image links, not computed or guessed.
# Used only if the corresponding live profile cannot be fetched, and only after
# matching the asset ID and decoding the actual image successfully.
OBSERVED = {
    "724980": "673932", "724981": "710b9c", "724983": "f099df",
    "724986": "a6567f", "724987": "022b99", "724988": "d12c66",
    "727772": "76ca50", "724991": "249411", "724989": "9e38f7",
    "728192": "645501", "724984": "d48f3f", "728510": "524b99",
    "724993": "a6eda7", "724992": "3b67c9",
    "724994": "e6024d", "733108": "e99bc2", "724996": "dcc344",
    "724997": "06fc43", "725744": "897f1c", "724998": "d412ba",
    "724999": "18f54c", "725000": "d9f9c1", "725001": "6d6273",
    "725002": "ce8896", "725003": "db0806", "725004": "dfb201",
    "725005": "4b226c", "725007": "f14c12", "725008": "719b59",
}

def download(url, accept):
    with urlopen(Request(url, headers={"User-Agent": "KiedySiatka/1.0", "Accept": accept}), timeout=20) as response:
        payload = response.read(8 * 1024 * 1024 + 1)
    if len(payload) > 8 * 1024 * 1024:
        raise ValueError("response too large")
    return payload

def discover(team, base, tour):
    original = team.get("logo", "")
    identity = crest_asset(original)
    if not identity:
        return team, {"name": team["name"], "error": "no known official asset"}
    profile = f"{base}/teams/tour/{tour}/id/{team['id']}/nocookies/1.html"
    options = []
    errors = []
    try:
        soup = BeautifulSoup(download(profile, "text/html"), "html.parser")
        for img in soup.select("img"):
            for field in ("src", "data-src", "data-lazy-src"):
                url = urljoin(profile, img.get(field) or "")
                if is_hd(url) and crest_asset(url) == identity:
                    options.append(url.replace("%3D", "=").replace("%3d", "="))
    except Exception as exc:
        errors.append(str(exc))
    if is_hd(original):
        options.append(original)
    host, asset, filename = identity
    if asset in OBSERVED:
        options.append(f"https://{host}/dl/{asset}/inline/scalex=300/{OBSERVED[asset]}/{filename}")
    for url in dict.fromkeys(options):
        try:
            content = download(url, "image/*")
            with Image.open(io.BytesIO(content)) as img:
                size, fmt = img.size, img.format
                img.verify()
            if fmt != "PNG" or size[0] < 300 or size[1] < 100:
                raise ValueError(f"unexpected image {fmt} {size}")
            team["logo"] = url
            return team, {"name": team["name"], "url": url, "width": size[0], "height": size[1]}
        except Exception as exc:
            errors.append(str(exc))
    return team, {"name": team["name"], "profile": profile, "error": "; ".join(errors) or "no matching 300px image"}

def main():
    report = {}
    for filename, base, tour in (
        ("tauron.json", "https://www.tauronliga.pl", 53),
        ("tauron1liga.json", "https://www.tauron1liga.pl", 55),
    ):
        path = ROOT / "data" / filename
        data = json.loads(path.read_text(encoding="utf-8"))
        before = json.dumps(data, ensure_ascii=False)
        teams = data["teams"]
        def worker(team):
            time.sleep(.5)
            return discover(team, base, tour)
        with ThreadPoolExecutor(max_workers=3) as pool:
            result = list(pool.map(worker, teams))
        data["teams"] = [t for t, _ in result]
        rows = [r for _, r in result]
        # Only same-asset verified URLs are substituted in match records.
        preserve_match_crests(data["matches"], data)
        if json.dumps(data, ensure_ascii=False) != before:
            atomic_json(path, data)
        report[filename] = rows
        for row in rows:
            print(json.dumps(row, ensure_ascii=False), flush=True)
        print(f"SUMMARY {filename}: {sum('url' in r for r in rows)}/{len(rows)} verified", flush=True)
    target = ROOT / "diagnostics" / "artifacts" / "pls-crests.json"
    atomic_json(target, report)

if __name__ == "__main__":
    main()
