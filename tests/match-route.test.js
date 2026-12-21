import test from 'node:test';
import assert from 'node:assert/strict';
import { matchIdentity, matchHash, matchKeyFromHash } from '../src/matchRoute.js';

test('match route is reversible and league-scoped', () => {
  const a = { leagueId: 'men', id: 17 };
  assert.equal(matchKeyFromHash(matchHash(a)), matchIdentity(a));
  assert.notEqual(matchIdentity(a), matchIdentity({ ...a, leagueId: 'first' }));
  assert.equal(matchIdentity(a), matchIdentity({ ...a, id: '17', home_sets: 3 }));
});
test('fallback fixture route retains Polish names and group', () => {
  const a = { leagueId: 'second', group: 'A', home: 'Ślepsk', away: 'Łódź', date: '21.12.2026' };
  assert.equal(matchKeyFromHash(matchHash(a)), matchIdentity(a));
  assert.notEqual(matchIdentity(a), matchIdentity({ ...a, group: 'B' }));
  assert.equal(matchKeyFromHash('#match/%'), null);
  assert.equal(matchKeyFromHash('#home'), null);
});
