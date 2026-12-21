import test from 'node:test';
import assert from 'node:assert/strict';
import { matchClub } from '../src/matchBranding.js';
import { localizeLogos } from '../src/services/leagueFeeds.js';

test('match branding uses official colour artwork but leaves list artwork white', () => {
  const original = 'https://www.tauronliga.pl/dl/724993/inline/scalex=300/a6eda7/zaksa.png';
  const feed = { teams: [{ id: '21', name: 'ZAKSA', logo: original }] };
  localizeLogos(feed, 'men');
  assert.equal(feed.teams[0].originalLogo, original);
  assert.match(feed.teams[0].logo, /^\.\/logos\/men\//);
  const branding = matchClub({ leagueId: 'men', home: 'ZAKSA', home_team_id: 21 }, feed.teams, 'home', new Map());
  assert.ok(branding.logo === original || branding.logo.startsWith('./logos-color/men/'));
  assert.equal(branding.fallback, feed.teams[0].logo);
  assert.equal(branding.rgb, '36, 92, 174');
});

test('missing match artwork falls back without inventing team colours', () => {
  const result = matchClub({ leagueId: 'men', home: 'Unknown' }, [], 'home', new Map());
  assert.equal(result.logo, '');
  assert.equal(result.rgb, '69, 69, 75');
});
