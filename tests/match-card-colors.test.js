import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchCardColors } from '../src/matchCardColors.js';

test('card palettes use league-scoped team IDs and neutral fallback', () => {
  const palette = JSON.parse(readFileSync('src/clubMatchColors.json', 'utf8'));
  const [home, away] = Object.keys(palette.men).slice(0, 2);
  const toRgb = color => [1,3,5].map(i => parseInt(color.slice(i,i+2),16)).join(', ');
  assert.deepEqual(matchCardColors({ leagueId: 'men', home_team_id: home, away_team_id: away }), {
    '--card-home-rgb': toRgb(palette.men[home].color),
    '--card-away-rgb': toRgb(palette.men[away].color),
  });
  assert.deepEqual(matchCardColors({ leagueId: 'unknown' }), {
    '--card-home-rgb': '115, 115, 123', '--card-away-rgb': '115, 115, 123',
  });
});
