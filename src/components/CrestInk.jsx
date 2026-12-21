import { memo } from 'react';

// Shared static filters: map the original artwork to white ink, with dark
// detail knocked out to the underlying surface. Average the RGB channels so
// saturated reds and blues get equal treatment, then retain the source alpha.
// The definitions stay mounted outside the scrolling/hidden tab panels.
function InkFilter({ id, reverse = false }) {
  const polarity = reverse ? '-0.333333 -0.333333 -0.333334 0 1' : '0.333333 0.333333 0.333334 0 0';
  return <filter id={id} x="0%" y="0%" width="100%" height="100%"
    colorInterpolationFilters="sRGB">
    <feColorMatrix in="SourceGraphic" type="matrix"
      values={'0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ' + polarity} result="ink" />
    <feComponentTransfer in="ink" result="coverage">
      <feFuncA type="table" tableValues="0 0.08 0.44 0.82 0.96 1 1" />
    </feComponentTransfer>
    <feComposite in="coverage" in2="SourceAlpha" operator="in" />
  </filter>;
}

export default memo(function CrestInk() {
  return <svg className="vh-crest-ink-defs" width="0" height="0"
    aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <InkFilter id="ks-crest-white" />
      <InkFilter id="ks-crest-white-reversed" reverse />
    </defs>
  </svg>;
});
