import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('match statuses are plain text in the shared UI typeface', () => {
  const component = readFileSync('src/components/MatchStatus.jsx', 'utf8');
  assert.match(component, /\{label\}/);
  assert.doesNotMatch(component, /<img|<svg|\.svg['"]/);
  const css = readFileSync('src/components/MatchStatus.css', 'utf8');
  assert.match(css, /font-family: var\(--font-ui\)/);
  assert.match(css, /color: #ffffff/);
  for (const kind of ['scheduled', 'live', 'finished']) {
    assert.equal(existsSync('src/assets/status-' + kind + '.svg'), false);
  }
});
