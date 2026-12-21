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
from urllib.parse import urljoin, urlsplit
from html.parser import HTMLParser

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
    "japan": "https://www.svleague.jp/common/img/cmn/img_headLogo_svl.png",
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

def dark_surface_variant(league, image):
    """Prepare transparent, dark-surface artwork once, not with CSS filters.

    Preserve the official TAURON sponsor tile and SuperLega shield.
    Only remove the white canvas on the two marks supplied on white.
    Adapt dark lettering to white where it would disappear on black.
    """
    if league not in ("men", "first", "second", "japan", "pomorska"):
        return image
    image = image.convert("RGBA")
    width, height = image.size
    has_transparency = image.getchannel("A").getextrema()[0] < 255
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if not a:
                continue
            if league in ("japan", "pomorska") and not has_transparency:
                # The supplied backgrounds are neutral white. Keep coloured
                # areas intact and preserve antialiasing at near-white edges.
                delta = 255 - min(r, g, b)
                if delta <= 9:
                    pixels[x, y] = (255, 255, 255, 0)
                    continue
                if delta < 55:
                    coverage = delta / 55
                    r, g, b = [max(0, min(255, round(255 - (255 - v) / coverage))) for v in (r, g, b)]
                    a = round(a * coverage)
            if league == "japan" and max(r, g, b) - min(r, g, b) < 30:
                # Official dark wordmark, adapted for a black surface.
                r = g = b = 255
            if league in ("men", "first") and x > width * .45:
                # The sponsor tile occupies the left 40%. The isolated
                # LIGA / 1. LIGA artwork on the right is white, retaining
                # the source alpha and exact letter shapes.
                r = g = b = 255
            elif league == "second" and x > width * .45 and b > r and b >= g:
                r = g = b = 255
            pixels[x, y] = (r, g, b, a)
    bounds = image.getchannel("A").getbbox()
    return image.crop(bounds) if bounds else image

class HeaderLogos(HTMLParser):
    def __init__(self):
        super().__init__()
        self.candidates = []
        self.header = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "header":
            self.header += 1
        if tag not in ("img", "source"):
            return
        src = attrs.get("src") or attrs.get("data-src") or attrs.get("srcset", "").split(" ")[0]
        if not src or src.startswith("data:"):
            return
        hint = " ".join((src, attrs.get("alt", ""), attrs.get("class", ""))).lower()
        if "logo" not in hint and "svリーグ" not in hint and "sv.league" not in hint:
            return
        if any(s in hint for s in ("partner", "sponsor", "club", "team", "jvl", "vleague_logo", "vleague-logo", "corporate")):
            return
        score = 4 * bool(self.header) + 3 * bool(re.search(r"sv[._-]?league|svl|svリーグ", hint)) + 2 * ("logo" in hint)
        self.candidates.append((score, src))

    def handle_endtag(self, tag):
        if tag == "header":
            self.header = max(0, self.header - 1)

def japan_header_mark():
    """Discover the official site artwork rather than guessing file paths."""
    candidates = {}
    for page in ("https://www.svleague.jp/en/", "https://www.svleague.jp/"):
        try:
            parser = HeaderLogos()
            parser.feed(download(page).decode("utf-8", errors="replace"))
            for score, src in parser.candidates:
                url = urljoin(page, src)
                if urlsplit(url).hostname != "www.svleague.jp" or urlsplit(url).scheme != "https":
                    continue
                candidates[url] = max(score, candidates.get(url, 0))
        except Exception as exc:
            print(f"Japan page: {exc}", flush=True)
    valid = []
    for url, score in sorted(candidates.items(), key=lambda item: -item[1])[:20]:
        print(f"Japan candidate {score}: {url}", flush=True)
        try:
            payload = download(url)
            svg = b"<svg" in payload[:2048]
            im = raster(payload, ".svg" if svg else ".png")
            if im.width < 2 * im.height or im.width < 120:
                continue
            # The league uses gold in the SV symbol. Reject unrelated marks.
            thumb = im.copy()
            thumb.thumbnail((150, 100))
            gold = sum(1 for r,g,b,a in thumb.getdata() if a > 128 and r > 100 and r >= g >= b and r-b > 25 and g-b > 12)
            if gold < 15:
                continue
            valid.append((score, svg, im.width, url, im))
            print(f"Japan valid {im.size}: {url}", flush=True)
        except Exception as exc:
            print(f"Japan rejected: {exc}", flush=True)
    if not valid:
        raise ValueError("no verified horizontal gold SV.LEAGUE logo in official page")
    _, _, _, url, im = max(valid, key=lambda x: x[:3])
    return im, url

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
        if catalog.get(league, {}).get('localAsset'):
            print(f'SKIP {league}: curated local artwork', flush=True)
            continue
        try:
            if league in PACKS:
                image, member = from_pack(league, url)
            elif league == "japan":
                image, url = japan_header_mark()
                member = None
            else:
                image, member = raster(download(url), ".svg" if url.endswith(".svg") else ".png"), None
            image = dark_surface_variant(league, image)
            if league == "japan" and image.width < image.height * 2:
                raise ValueError("expected official horizontal SV.LEAGUE header mark")
            image.thumbnail((720, 400), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            image.save(buf, format="PNG", optimize=True)
            data = buf.getvalue()
            name = league + "-" + hashlib.sha256(data).hexdigest()[:10] + ".png"
            (OUT / name).write_bytes(data)
            catalog[league] = {"file": name, "source": url, **({"archiveMember": member} if member else {}), **({"role": "regional"} if league == "pomorska" else {}), **({"variant": "horizontal"} if league == "japan" else {})}
            print(f"OK {league}: {name} {image.size} {len(data)} bytes", flush=True)
        except Exception as exc:
            print(f"WARNING {league}: {exc}", flush=True)
    CATALOG.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")

if __name__ == "__main__":
    main()
