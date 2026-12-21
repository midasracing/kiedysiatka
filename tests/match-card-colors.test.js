import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchCardColors } from '../src/matchCardColors.js';

test('card palettes use league-scoped team IDs and neutral fallback', () => {
  const palette = JSON.parse(readFileSync('src/clubMatchColors.json', 'utf8'));
  const [home, away] = Object.keys(palette.men).slice(0, 2);
  const toRgb = color => [1,3,5].map(i => parseInt(color.slice(i,i+2),16)).join(', ');
  const known = matchCardColors({ leagueId: 'men', home_team_id: home, away_team_id: away });
  assert.equal(known['--card-home-rgb'], toRgb(palette.men[home].color));
  assert.equal(known['--card-away-rgb'], toRgb(palette.men[away].color));
  const unknown = matchCardColors({ leagueId: 'unknown' });
  assert.equal(unknown['--card-home-rgb'], '115, 115, 123');
  assert.equal(unknown['--card-away-rgb'], '115, 115, 123');
  assert.equal(unknown['--card-home-tint'], unknown['--card-away-tint']);
});

test('organic blends vary by fixture and remain stable on score updates', () => {
  const fixture = { leagueId: 'men', id: '123', home_team_id: '2', away_team_id: '3' };
  const initial = matchCardColors(fixture);
  assert.deepEqual(initial, matchCardColors({...fixture, home_sets: 2, away_sets: 1}));
  const variants = Array.from({length: 24}, (_, i) =>
    JSON.stringify(matchCardColors({...fixture, id: String(i)})));
  assert.ok(new Set(variants).size > 20);
  assert.ok(parseInt(initial['--card-blend-start']) < parseInt(initial['--card-blend-end']));
  assert.notEqual(initial['--card-home-wave-y'], initial['--card-away-wave-y']);
});

test('background blends tinted team colours directly without a black centre stop', () => {
  const css = readFileSync('src/components/MatchCards.css', 'utf8');
  assert.match(css, /linear-gradient\(var\(--card-gradient-angle\),\s*rgb\(var\(--card-home-tint\)\) var\(--card-blend-start\),\s*rgb\(var\(--card-away-tint\)\) var\(--card-blend-end\)\)/);
  assert.match(css, /radial-gradient\(ellipse var\(--card-wave-width\)/);
  assert.doesNotMatch(css, /transparent 50%|backdrop-filter:/);
});
