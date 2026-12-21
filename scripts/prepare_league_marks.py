"""Fetch competition marks from the official press packs and league sites.
No fabricated league branding. Preserve existing verified files on failures.
"""
import hashlib
import io
import json
import re
import unicodedata
import zipfile
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image
import cairosvg

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/league-marks"
CATALOG = ROOT / "src/leagueMarks.json"
PACKS = {
    "men": "https://www.pls.pl/dl/725601/3d2879/TAURON_LIGA.zip",
    "first": "https://www.pls.pl/dl/725599/267c9d/TAURON_1._LIGA_LOGO.zip",
}
DIRECT = {
    "second": "https://assets.volleystation.com/website/branding/website/13/logo_horizontal.svg",
    "pomorska": "https://assets.volleystation.com/website/branding/website/216/logo_horizontal.png",
    "italy": "https://images.volleyballworld.com/image/upload/t_q_eco/v1726058387/assets/competition-logos/Super%20Lega/CREDEM-SUPERLEGA-logo-squared.png",
    "japan": "https://www.svleague.jp/ext/userfiles_2018/topics/news/2023-24/VLEAGUE%20REBORN/%E3%83%AA%E3%83%BC%E3%82%B0%E3%83%AD%E3%82%B4.png",
}

def download(url):
    with urlopen(Request(url, headers={"User-Agent": "KiedySiatka/1.0"}), timeout=30) as response:
        payload = response.read(64 * 1024 * 1024 + 1)
    if len(payload) > 64 * 1024 * 1024:
        raise ValueError("oversized download")
    return payload

def norm(value):
    return unicodedata.normalize("NFKD", value.lower().replace("ł", "l")).encode("ascii", "ignore").decode()

def raster(payload, suffix):
    if suffix == ".svg":
        payload = cairosvg.svg2png(bytestring=payload, output_width=600)
    with Image.open(io.BytesIO(payload)) as im:
        im = im.convert("RGBA")
    if min(im.size) < 20:
        raise ValueError("too small")
    bounds = im.getchannel("A").getbbox()
    if not bounds:
        raise ValueError("empty mark")
    return im.crop(bounds)

def from_pack(league, url):
    candidates = []
    with zipfile.ZipFile(io.BytesIO(download(url))) as pack:
        for member in pack.infolist():
            name = norm(member.filename)
            suffix = Path(name).suffix
            print(f"{league} archive member: {member.filename}", flush=True)
            if member.is_dir() or suffix not in (".png", ".svg", ".jpg", ".jpeg") or member.file_size > 12 * 1024 * 1024:
                continue
            if any(word in name for word in ("__macosx", "kobiet", "women", "puchar", "superpuchar", "siatkowki plazowej")):
                continue
            # The official archives are league-specific. Prefer an explicitly
            # named league variant, and a light-on-dark mark when available.
            if league == "men" and re.search(r"1[ ._-]*liga|pierwsza", name):
                continue
            try:
                image = raster(pack.read(member), suffix)
            except Exception:
                continue
            white = any(word in name for word in ("bial", "white", "negative", "negatyw", "dark background", "na ciem"))
            named = "tauron" in name and "liga" in name
            score = (int(named), int("black" not in name), int(white), int(image.width > image.height * 1.4),
                     int(suffix == ".svg"), int(suffix == ".png"), min(image.width, 1200))
            candidates.append((score, member.filename, image))
    if not candidates:
        raise ValueError("no suitable image in official archive")
    _, name, image = max(candidates, key=lambda x: x[0])
    print(f"{league} selected: {name}", flush=True)
    return image, name

def main():
    catalog = json.loads(CATALOG.read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for league, url in {**PACKS, **DIRECT}.items():
        try:
            if league in PACKS:
                image, member = from_pack(league, url)
            else:
                image, member = raster(download(url), ".svg" if url.endswith(".svg") else ".png"), None
            image.thumbnail((720, 400), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            image.save(buf, format="PNG", optimize=True)
            data = buf.getvalue()
            name = league + "-" + hashlib.sha256(data).hexdigest()[:10] + ".png"
            (OUT / name).write_bytes(data)
            catalog[league] = {"file": name, "source": url, **({"archiveMember": member} if member else {}), **({"role": "regional"} if league == "pomorska" else {})}
            print(f"OK {league}: {name} {image.size} {len(data)} bytes", flush=True)
        except Exception as exc:
            print(f"WARNING {league}: {exc}", flush=True)
    CATALOG.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")

if __name__ == "__main__":
    main()
