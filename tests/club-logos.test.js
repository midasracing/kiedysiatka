import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LEAGUES, flattenFeed } from '../src/data.js';
import { localizeLogos } from '../src/services/leagueFeeds.js';

for (const league of LEAGUES) {
  test(league.id + ' uses only versioned white club artwork', () => {
    const feed = JSON.parse(readFileSync('data/' + league.file));
    localizeLogos(feed, league.id);
    for (const team of flattenFeed(feed, league.id).teams) {
      const prefix = './logos/' + league.id + '/' + team.id + '-';
      assert.ok(team.logo.startsWith(prefix), team.name);
      const png = readFileSync('public/' + team.logo);
      const hash = createHash('sha256').update(png).digest('hex').slice(0, 10);
      assert.equal(team.logo, prefix + hash + '.png');
      assert.equal(png.readUInt32BE(16), 336);
      assert.equal(png.readUInt32BE(20), 336);
      assert.equal(png[25], 3);
      const palette = png.indexOf('PLTE');
      assert.ok(palette > 0);
      assert.ok(png.subarray(palette + 4, palette + 4 + png.readUInt32BE(palette - 4)).every(v => v === 255));
      assert.ok(png.indexOf('tRNS') > palette);
    }
  });
}

test('updated upstream URLs cannot override club art or supply unknown teams', () => {
  const feed = { teams: [{ id: 2 }, { id: 'unknown' }] };
  localizeLogos(feed, 'men');
  const original = feed.teams[0].logo;
  for (const team of feed.teams) team.logo = 'https://example.org/new.png';
  localizeLogos(feed, 'men');
  assert.equal(feed.teams[0].logo, original);
  assert.equal(feed.teams[1].logo, '');
});
