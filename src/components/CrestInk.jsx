import { memo } from 'react';

// White line-art. Trace local contrast rather than an absolute brightness
// threshold: a smooth colour gradient is not an edge. Keep one silhouette
// contour, suppress competing detail immediately beside it, and retain
// antialiasing so fine lettering is not quantized into jagged pixels.
export default memo(function CrestInk() {
  return <svg className="vh-crest-ink-defs" width="0" height="0"
    aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="ks-crest-outline" x="0%" y="0%" width="100%" height="100%"
        colorInterpolationFilters="sRGB" primitiveUnits="userSpaceOnUse">
        <feMorphology in="SourceAlpha" operator="erode" radius="1" result="inside" />
        <feComposite in="SourceAlpha" in2="inside" operator="out" result="silhouetteEdge" />
        <feMorphology in="SourceAlpha" operator="erode" radius="2" result="detailArea" />

        <feColorMatrix in="SourceGraphic" type="matrix"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .333333 .333333 .333334 0 0"
          result="lightness" />
        <feComposite in="lightness" in2="SourceAlpha" operator="in" result="maskedLightness" />
        <feGaussianBlur in="maskedLightness" stdDeviation=".35" result="smoothLightness" />
        <feMorphology in="smoothLightness" operator="dilate" radius="1" result="localHigh" />
        <feMorphology in="smoothLightness" operator="erode" radius="1" result="localLow" />
        <feComposite in="localHigh" in2="localLow" operator="arithmetic"
          k1="0" k2="1" k3="-1" k4="0" result="localContrast" />
        <feComponentTransfer in="localContrast" result="detailInk">
          <feFuncA type="table" tableValues="0 0 0.55 1 1 1 1 1 1" />
        </feComponentTransfer>
        <feComposite in="detailInk" in2="detailArea" operator="in" result="interiorLines" />
        <feMerge result="lines">
          <feMergeNode in="silhouetteEdge" />
          <feMergeNode in="interiorLines" />
        </feMerge>
        <feFlood floodColor="#ffffff" result="whiteInk" />
        <feComposite in="whiteInk" in2="lines" operator="in" />
      </filter>
    </defs>
  </svg>;
});
