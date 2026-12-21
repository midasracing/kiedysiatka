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
// Tint both ends against the same dark surface before blending. The
// middle therefore mixes the two club colours, not transparent black.
function tint(color) {
  return color.split(', ').map((value, i) =>
    Math.round([23, 23, 25][i] * .70 + Number(value) * .30)).join(', ');
}

// Stable per-fixture variation: no random changes on feed refresh,
// re-render or scroll. All geometry is resolved once per card render.
function fixtureSeed(match) {
  const identity = JSON.stringify([match.leagueId, match.id ??
    [match.date, match.home_team_id ?? match.home, match.away_team_id ?? match.away]]);
  let hash = 2166136261;
  for (let i = 0; i < identity.length; i++) {
    hash = Math.imul(hash ^ identity.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

export function matchCardColors(match) {
  const home = rgb(match.leagueId, match.home_team_id);
  const away = rgb(match.leagueId, match.away_team_id);
  const seed = fixtureSeed(match);
  const center = 40 + (seed % 21);
  const half = 20 + ((seed >>> 6) % 8);
  const flip = (seed >>> 15) & 1;
  return {
    '--card-home-rgb': home,
    '--card-away-rgb': away,
    '--card-home-tint': tint(home),
    '--card-away-tint': tint(away),
    '--card-gradient-angle': (72 + ((seed >>> 3) % 37)) + 'deg',
    '--card-blend-start': (center - half) + '%',
    '--card-blend-end': (center + half) + '%',
    '--card-home-wave-x': (26 + ((seed >>> 10) % 18)) + '%',
    '--card-away-wave-x': (57 + ((seed >>> 18) % 18)) + '%',
    '--card-home-wave-y': flip ? '112%' : '-12%',
    '--card-away-wave-y': flip ? '-12%' : '112%',
    '--card-wave-width': (42 + ((seed >>> 23) % 12)) + '%',
  };
}
