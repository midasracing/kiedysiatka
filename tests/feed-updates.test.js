import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { validateFeed } from '../src/services/leagueFeeds.js';
import { isFeedStale, shareFeedValue, STALE_FEED_MS } from '../src/feedUpdates.js';
import { fetchLeague, matchesFromFeeds, LEAGUES } from '../src/data.js';

test('a successful download does not make an old source snapshot fresh', () => {
  const now = Date.parse('2026-11-22T13:00:00Z');
  assert.equal(isFeedStale({ updated_at: '2026-11-07T18:05:47Z' }, now), true);
  assert.equal(isFeedStale({ updated_at: '2026-11-22T12:00:00Z' }, now), false);
  assert.equal(isFeedStale({ updated_at: new Date(now - STALE_FEED_MS).toISOString() }, now), false);
});

test('missing metadata is not presented as a known stale timestamp', () => {
  assert.equal(isFeedStale(undefined), false);
  assert.equal(isFeedStale({ updated_at: 'invalid' }), false);
});

const fixture = () => ({ updated_at: '2026-10-31T15:00:00Z', teams: [{ name: 'A', logo: '/a.svg' }], matches: [
  { id: 'live', date: '31.10.2026', time: '15:00', home: 'A', away: 'B', status: 'live', home_sets: 1, away_sets: 0, current_points: '20:19', set_scores: ['25:20'] },
  { id: 'next', date: '31.10.2026', time: '18:00', home: 'C', away: 'D', status: 'scheduled' }
] });

test('a live score update retains other cards, team logos and normalized match identities', () => {
  const previous = fixture();
  const oldViews = matchesFromFeeds({ men: previous });
  const incoming = fixture();
  incoming.matches[0].current_points = '21:19';
  const next = shareFeedValue(previous, incoming);
  assert.equal(previous.matches[0].current_points, '20:19');
  assert.equal(next.teams, previous.teams);
  assert.equal(next.matches[1], previous.matches[1]);
  assert.notEqual(next.matches[0], previous.matches[0]);
  const views = matchesFromFeeds({ men: next });
  assert.equal(views[1], oldViews[1]);
  assert.equal(views[0].current_points, '21:19');
});

test('finishing a live match removes stale fields even when the source timestamp is unchanged', () => {
  const previous = fixture(), incoming = fixture();
  Object.assign(incoming.matches[0], { status: 'finished', home_sets: 3, away_sets: 1 });
  delete incoming.matches[0].current_points;
  const next = shareFeedValue(previous, incoming);
  assert.equal(next.matches[0].status, 'finished');
  assert.equal(next.matches[0].home_sets, 3);
  assert.equal(Object.hasOwn(next.matches[0], 'current_points'), false);
  assert.equal(next.matches[1], previous.matches[1]);
});

test('schedule insertions and removals preserve unchanged matches by identity', () => {
  const previous = fixture();
  const incoming = fixture();
  incoming.matches.unshift({ id: 'new', home: 'E', away: 'F', date: '31.10.2026', time: '14:00' });
  const next = shareFeedValue(previous, incoming);
  assert.equal(next.matches[1], previous.matches[0]);
  assert.equal(next.matches[2], previous.matches[1]);
  const removed = shareFeedValue(next, fixture());
  assert.equal(removed.matches.length, 2);
  assert.equal(removed.matches[0], previous.matches[0]);
});

test('every poll reaches the source while identical snapshots avoid parsing and object churn', async t => {
  let payload = fixture();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    calls.push({ path, options });
    return new Response(JSON.stringify(payload));
  });
  const a = await fetchLeague(LEAGUES[0]);
  const b = await fetchLeague(LEAGUES[0]);
  assert.equal(a, b);
  payload = fixture();
  payload.matches[0].current_points = '22:19';
  const c = await fetchLeague(LEAGUES[0]);
  assert.equal(c.matches[1], a.matches[1]);
  assert.equal(c.matches[0].current_points, '22:19');
  assert.equal(c.teams, a.teams);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.options.cache === 'no-cache'));
});

test('a malformed snapshot cannot replace the last verified cached league', async t => {
  let text = JSON.stringify(fixture());
  const league = { id: 'format-audit', file: 'format-audit.json' };
  t.mock.method(globalThis, 'fetch', async () => new Response(text));
  const previous = await fetchLeague(league);
  for (const malformed of ['[]', 'null', 'bad json', '42', '{}', '{"error":true}', '{"matches":[],"teams":{}}', '{"matches":[null],"teams":[]}']) {
    text = malformed;
    await assert.rejects(fetchLeague(league));
  }
  text = JSON.stringify(fixture());
  assert.equal(await fetchLeague(league), previous);
});

test('a malformed group or wrong league is rejected before caching', async t => {
  const league = { id: 'second', file: 'validation-audit.json' };
  let payload = { league: 'second', groups: [{ name: 'Grupa 1', teams: [], matches: [] }] };
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(payload)));
  const previous = await fetchLeague(league);
  payload = { league: 'men', groups: [] };
  await assert.rejects(fetchLeague(league));
  payload = { groups: [null] };
  await assert.rejects(fetchLeague(league));
  payload = { league: 'second', groups: [{ name: 'Grupa 1', teams: [], matches: [] }] };
  assert.equal(await fetchLeague(league), previous);
});

test('all six published snapshots satisfy frontend validation', async () => {
  for (const league of LEAGUES) {
    const feed = JSON.parse(await readFile(new URL('../data/' + league.file, import.meta.url), 'utf8'));
    assert.doesNotThrow(() => validateFeed(feed, league.id), league.id);
  }
});

test('verified production versions skip unchanged payloads but not stale or forced responses', async t => {
  const league = { id: 'version-audit', file: 'version-audit.json' };
  const old = JSON.stringify(fixture());
  const changed = fixture();
  changed.matches[0].current_points = '22:19';
  const next = JSON.stringify(changed);
  const hash = value => createHash('sha256').update(value).digest('hex');
  let body = old, calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return new Response(body); });
  await fetchLeague(league, undefined, { version: hash(old) });
  await fetchLeague(league, undefined, { version: hash(old) });
  assert.equal(calls, 1);
  // A stale HTTP response cannot be marked as the newly advertised version.
  await fetchLeague(league, undefined, { version: hash(next) });
  body = next;
  const current = await fetchLeague(league, undefined, { version: hash(next) });
  assert.equal(calls, 3);
  assert.equal(current.matches[0].current_points, '22:19');
  await fetchLeague(league, undefined, { version: hash(next) });
  assert.equal(calls, 3);
  await fetchLeague(league, undefined, { version: hash(next), force: true });
  assert.equal(calls, 4);
});
