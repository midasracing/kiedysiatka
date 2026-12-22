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

test('club colours are darkened by 65% and remain stable on score updates', () => {
  const fixture = { leagueId: 'men', id: '123', home_team_id: '2', away_team_id: '3' };
  const initial = matchCardColors(fixture);
  const expectedTint = rgb => rgb.split(', ').map(value =>
    Math.round(8 * .65 + Number(value) * .35)).join(', ');
  assert.equal(initial['--card-home-tint'], expectedTint(initial['--card-home-rgb']));
  assert.equal(initial['--card-away-tint'], expectedTint(initial['--card-away-rgb']));
  assert.deepEqual(initial, matchCardColors({...fixture, home_sets: 2, away_sets: 1}));
});

test('the horizontal background mixes both club tints equally at the centre', () => {
  const css = readFileSync('src/components/MatchCards.css', 'utf8');
  assert.match(css, /linear-gradient\(90deg,\s*rgb\(var\(--card-home-tint\)\) 0%,\s*rgb\(var\(--card-away-tint\)\) 100%\)/);
  assert.match(css, /linear-gradient\(180deg, transparent 56%, rgba\(8, 8, 8, \.80\) 78%\)/);
  assert.doesNotMatch(css, /radial-gradient\(|transparent 50%|backdrop-filter:/);
});

test('only the match information controls use the red accent', () => {
  const css = readFileSync('src/components/MatchCards.css', 'utf8');
  const jsx = readFileSync('src/components/MatchCards.jsx', 'utf8');
  assert.match(css, /\.vh-match-info-button\s*\{\s*color: #ff2525;/);
  assert.equal((jsx.match(/className="vh-details-button vh-match-info-button"/g) || []).length, 2);
  assert.match(jsx, /<a key=\{url\} className="vh-details-button"/);
  assert.match(jsx, /scores\.length > 0 && <button className="vh-details-button"/);
});
