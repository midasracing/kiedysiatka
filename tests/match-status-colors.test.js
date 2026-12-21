import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('all match status artwork is white on a transparent background', () => {
  for (const kind of ['scheduled', 'live', 'finished']) {
    const svg = readFileSync('src/assets/status-' + kind + '.svg', 'utf8');
    assert.match(svg, /fill="#ffffff"/);
    assert.doesNotMatch(svg, /#ff0000|<rect|<filter/);
  }
  assert.match(readFileSync('src/components/MatchStatus.css', 'utf8'), /color: #ffffff/);
});
