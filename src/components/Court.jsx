import { memo } from 'react';

// Metres from the centre of an 18 × 9 m court. Each metre towards the
// viewer moves every point two units left and six down, at any height.
function point(x, depth, height = 0) {
  return [200 + 18.5 * x - 2 * depth, 76 + 6 * depth - 13 * height];
}

function floor(halfLength, halfWidth, front = halfWidth) {
  return [
    point(-halfLength, -halfWidth), point(halfLength, -halfWidth),
    point(halfLength, front), point(-halfLength, front)
  ].join(' ');
}

const post = 5.5;
const tape = 2.43;
function across(x, depth, height = 0) {
  const [x1, y1] = point(x, -depth, height);
  const [x2, y2] = point(x, depth, height);
  return { x1, y1, x2, y2 };
}

export default memo(function Court() {
  return <svg className="vh-court-drawing" viewBox="0 0 400 116" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="court-floor" x2="0" y2="1">
        <stop stopColor="#197ea6" />
        <stop offset="1" stopColor="#104475" />
      </linearGradient>
      <linearGradient id="court-front" x2="0" y2="1">
        <stop stopColor="#21b0bb" />
        <stop offset="1" stopColor="#097e99" />
      </linearGradient>
    </defs>
    <polygon points={floor(9.8, post, post + .65)} fill="#0b1c34" />
    <polygon data-court-apron="" points={floor(9.8, post)} fill="#193953" stroke="#5486a3" strokeWidth=".7" />
    <g stroke="#ecfbff" strokeWidth="1.3">
      <polygon data-court-line="boundary" points={floor(9, 4.5)} fill="url(#court-floor)" />
      <polygon data-court-line="attack" points={floor(3, 4.5)} fill="url(#court-front)" />
      <line data-court-line="centre" {...across(0, 4.5)} />
    </g>
    <g data-court-net="" stroke="#f4fcff" strokeLinecap="round">
      <polygon points={[point(0, -post, tape), point(0, post, tape),
        point(0, post, tape - 1), point(0, -post, tape - 1)].join(' ')}
        fill="#071b32" fillOpacity=".8" strokeWidth=".7" />
      <line {...across(0, post, tape - .5)} strokeWidth=".55" />
      {[-4, -2, 0, 2, 4].map(d =>
        <polyline key={d} points={[point(0, d, tape), point(0, d, tape - 1)].join(' ')} strokeWidth=".55" />)}
      <line data-tape="" {...across(0, post, tape)} strokeWidth="1.9" />
      {[-post, post].map(d =>
        <polyline key={d} data-post="" points={[point(0, d), point(0, d, tape)].join(' ')} strokeWidth="2.1" />)}
    </g>
    {['home', 'away'].map((side, i) => <g key={side} transform={`translate(${point(i ? 6.7 : -6.7, 0)})`}>
      <path d="M0 -66V0" stroke="white" opacity=".8" />
      <ellipse rx="12" ry="5" fill="#041327" opacity=".35" />
      <ellipse rx="7" ry="3" fill={`rgb(var(--match-${side}-rgb))`} stroke="#fff" />
    </g>)}
  </svg>;
});
