import test from 'node:test';
import assert from 'node:assert/strict';
import { matchCardMeta } from '../src/matchCardMeta.js';

test('PLS cards show round and phase without repeating league', () => {
  assert.deepEqual(matchCardMeta({leagueName: 'TAURON Liga', round: 13, phase: 'Zasadnicza'}), ['Kolejka 13', 'Faza zasadnicza']);
});
test('international round and rematch details are not repeated', () => {
  assert.deepEqual(matchCardMeta({leagueName: 'SuperLega', round: 1, phase: 'Zasadnicza', group: 'Kolejka 1 · rewanże'}), ['Kolejka 1', 'Faza zasadnicza', 'rewanże']);
  assert.deepEqual(matchCardMeta({leagueName: 'SV.League', round: 3, phase: 'Zasadnicza', group: 'Kolejka 3 · mecz 2'}), ['Kolejka 3', 'Faza zasadnicza', 'mecz 2']);
});
test('regional group labels are preserved without invented phases', () => {
  assert.deepEqual(matchCardMeta({leagueId: 'second', leagueName: 'II Liga Mężczyzn', round: 5, phase: '2 liga Mężczyzn Grupa 1', group: 'Grupa 1'}), ['Kolejka 5', 'Grupa 1']);
  assert.deepEqual(matchCardMeta({leagueId: 'pomorska', leagueName: 'Pomorska III Liga', round: 4, phase: 'Pomorska III Liga Męska'}), ['Kolejka 4']);
  assert.deepEqual(matchCardMeta({leagueName: 'TAURON Liga'}), []);
});
test('standalone cards retain league context', () => {
  assert.deepEqual(matchCardMeta({leagueName: 'TAURON Liga', round: 13, phase: 'Zasadnicza'}, true), ['TAURON Liga', 'Kolejka 13', 'Faza zasadnicza']);
});
