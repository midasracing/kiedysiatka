import catalog from './clubMatchColors.json' with { type: 'json' };
import { normalizeName } from './data.js';

const base = import.meta.env?.BASE_URL ?? './';
export function matchClub(match, roster, side, whiteLogos) {
  const name = match?.[side] || '';
  const id = match?.[side + '_team_id'];
  const normalized = normalizeName(name);
  const team = (id != null && roster.find(t => String(t.id) === String(id))) ||
    roster.find(t => normalizeName(t.name) === normalized);
  const league = catalog[match?.leagueId];
  const entry = team && league && Object.hasOwn(league, team.id) ? league[team.id] : null;
  const local = entry?.file && entry.source === team?.originalLogo
    ? base + 'logos-color/' + match.leagueId + '/' + entry.file : '';
  const color = entry?.color || '#45454b';
  const rgb = /^#[0-9a-f]{6}$/i.test(color)
    ? [1,3,5].map(i => parseInt(color.slice(i,i+2),16)).join(', ') : '69, 69, 75';
  return { name, logo: local || team?.originalLogo || '', fallback: team?.logo || whiteLogos.get(normalized), rgb };
}
