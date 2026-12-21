import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('league heading contains no flag emoji and uses official identity', () => {
  const code = readFileSync('src/components/MatchCards.jsx', 'utf8');
  assert.match(code, /<LeagueMark league=\{group.league\}/);
  assert.doesNotMatch(code, /im-flag|league\.flag|[\u{1F1E6}-\u{1F1FF}]/u);
});
test('local league marks have content-versioned filenames', () => {
  const catalog = JSON.parse(readFileSync('src/leagueMarks.json'));
  for (const [id, entry] of Object.entries(catalog)) {
    if (!entry.file) continue;
    const bytes = readFileSync('public/league-marks/' + entry.file);
    assert.equal(entry.file, id + '-' + createHash('sha256').update(bytes).digest('hex').slice(0,10) + '.png');
  }
});

test('league marks do not have added background tiles', () => {
  const css = readFileSync('src/components/LeagueMark.css', 'utf8');
  assert.doesNotMatch(css, /background(?:-color)?\s*:\s*(?:#fff\b|#ffffff\b|white\b)/i);
});

test('grouped match cards do not repeat the league heading', () => {
  const code = readFileSync('src/components/MatchCards.jsx', 'utf8');
  assert.match(code, /showLeagueName=\{!showLeagueHeading\}/);
  assert.match(code, /matchCardMeta\(match, showLeagueName\)/);
  assert.match(code, /showLeagueName = true/);
});
test('SuperLega has a readable name alongside its official mark', () => {
  const code = readFileSync('src/components/LeagueMark.jsx', 'utf8');
  assert.match(code, /const showName = regional \|\| league\.id === 'italy'/);
});

test('Japan uses the supplied horizontal gold and white vector with no background', () => {
  const catalog = JSON.parse(readFileSync('src/leagueMarks.json', 'utf8'));
  const code = readFileSync('src/components/LeagueMark.jsx', 'utf8');
  assert.equal(catalog.japan.variant, 'horizontal');
  assert.equal(catalog.japan.localAsset, 'sv-league.svg');
  assert.match(code, /import japanMark from/);
  const svg = readFileSync('src/assets/' + catalog.japan.localAsset, 'utf8');
  assert.match(svg, /fill="#917934"/);
  assert.match(svg, /fill="#ffffff"/);
  assert.doesNotMatch(svg, /<rect|<image|<filter|<text/);
  const script = readFileSync('scripts/prepare_league_marks.py', 'utf8');
  assert.match(script, /catalog\.get\(league, \{\}\)\.get\('localAsset'\)/);
});
