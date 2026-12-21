"""Preserve a verified larger PLS crest only for the same underlying asset."""
import re
from urllib.parse import unquote, urlsplit

PLS_HOSTS = {"www.tauronliga.pl", "www.tauron1liga.pl"}

def crest_asset(url):
    parsed = urlsplit(url or "")
    if parsed.scheme != "https" or parsed.hostname not in PLS_HOSTS:
        return None
    match = re.fullmatch(r"/dl/(\d+)/inline/[^/]+/[^/]+/([^/]+)", unquote(parsed.path))
    return (parsed.hostname, *match.groups()) if match else None

def is_hd(url):
    return bool(crest_asset(url) and "/scalex=300/" in unquote(urlsplit(url).path))

def preserve_hd(current, previous):
    if is_hd(previous) and (not current or crest_asset(current) == crest_asset(previous)):
        return previous
    return current or previous or ""

def preserve_match_crests(matches, previous):
    by_id = {str(t["id"]): t.get("logo", "") for t in previous.get("teams", []) if t.get("id")}
    for match in matches:
        for side in ("home", "away"):
            field = side + "_logo"
            match[field] = preserve_hd(match.get(field, ""), by_id.get(str(match.get(side + "_team_id")), ""))
