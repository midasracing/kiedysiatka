// Scope match IDs to the league and group. Some imported matches do not
// have an official ID, so retain the fixture identity as a fallback.
export function matchIdentity(match) {
  return JSON.stringify([match.leagueId, match.group || '', match.id == null
    ? [match.date, match.time || '', match.home, match.away] : String(match.id)]);
}
export function matchHash(match) {
  return '#match/' + encodeURIComponent(matchIdentity(match));
}
export function matchKeyFromHash(hash) {
  if (!hash.startsWith('#match/')) return null;
  try {
    const key = decodeURIComponent(hash.slice(7));
    const value = JSON.parse(key);
    return Array.isArray(value) && value.length === 3 ? key : null;
  } catch { return null; }
}
