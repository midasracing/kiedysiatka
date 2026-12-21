// Present the actual fixture metadata, without repeating the league heading.
const clean = value => String(value ?? '').trim();
const key = value => clean(value).toLocaleLowerCase('pl-PL').replace(/[^\p{L}\p{N}]/gu, '');

export function matchCardMeta(match, showLeagueName = false) {
  const league = clean(match.leagueName || match.competition);
  const group = clean(match.group);
  const phase = clean(match.phase);
  const round = clean(match.round);
  const groupParts = group.split(/\s*·\s*/).filter(Boolean);
  const groupRound = groupParts.find(part => /^kolejka\s+\d+$/i.test(part));
  const roundLabel = round ? (/^kolejka\s/i.test(round) ? round : 'Kolejka ' + round) : groupRound || '';
  const parts = [];
  if (showLeagueName && league) parts.push(league);
  if (roundLabel) parts.push(roundLabel);
  // VolleyStation sometimes uses the competition/group name as its phase.
  // Keep the group, but do not display a redundant league name as a phase.
  const phaseIsGroup = group && key(phase).endsWith(key(group));
  const phaseIsLeague = key(phase) === key(league) || key(phase) === key(match.competition)
    || (match.leagueId === 'pomorska' && key(phase) === 'pomorskaiiiligamęska');
  if (phase && !phaseIsLeague && !phaseIsGroup) {
    parts.push(/^zasadnicza$/i.test(phase) ? 'Faza zasadnicza' : phase);
  }
  for (const part of groupParts) {
    if (/^kolejka\s+\d+$/i.test(part) && roundLabel) continue;
    if (!parts.some(value => key(value) === key(part)) && key(part) !== key(league)) parts.push(part);
  }
  return parts;
}
