import catalog from './clubMatchColors.json' with { type: 'json' };

// Use the already prepared league-scoped palettes. No image sampling,
// extra network requests or colour processing on the scrolling path.
const neutral = '115, 115, 123';
function rgb(league, id) {
  const entries = Object.hasOwn(catalog, league) ? catalog[league] : null;
  const entry = entries && Object.hasOwn(entries, id) ? entries[id] : null;
  const color = entry?.color;
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)
    ? [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)).join(', ')
    : neutral;
}
// Darken each club colour by 65% against the same near-black surface.
// A horizontal gradient then mixes both tints equally at the centre.
function tint(color) {
  return color.split(', ').map(value =>
    Math.round(8 * .65 + Number(value) * .35)).join(', ');
}

export function matchCardColors(match) {
  const home = rgb(match.leagueId, match.home_team_id);
  const away = rgb(match.leagueId, match.away_team_id);
  return {
    '--card-home-rgb': home,
    '--card-away-rgb': away,
    '--card-home-tint': tint(home),
    '--card-away-tint': tint(away),
  };
}
