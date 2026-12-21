import { memo } from 'react';

// White line-art, not grayscale: trace the silhouette and the transitions
// between dark and light areas. Large flat areas remain transparent while
// narrow lettering and crest details remain white. One shared static filter;
// no extra image requests, canvas readbacks, or scroll-driven processing.
export default memo(function CrestInk() {
  return <svg className="vh-crest-ink-defs" width="0" height="0"
    aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="ks-crest-outline" x="0%" y="0%" width="100%" height="100%"
        colorInterpolationFilters="sRGB" primitiveUnits="userSpaceOnUse">
        <feMorphology in="SourceAlpha" operator="erode" radius="1" result="inside" />
        <feComposite in="SourceAlpha" in2="inside" operator="out" result="silhouetteEdge" />
        <feColorMatrix in="SourceGraphic" type="matrix"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .333333 .333333 .333334 0 0"
          result="lightness" />
        <feComponentTransfer in="lightness" result="binaryLight">
          <feFuncA type="discrete" tableValues="0 0 1 1" />
        </feComponentTransfer>
        <feComposite in="binaryLight" in2="SourceAlpha" operator="in" result="lightMask" />
        <feMorphology in="lightMask" operator="erode" radius="1" result="lightInterior" />
        <feComposite in="lightMask" in2="lightInterior" operator="out" result="lightLines" />
        <feMerge result="lines">
          <feMergeNode in="silhouetteEdge" />
          <feMergeNode in="lightLines" />
        </feMerge>
        <feFlood floodColor="#ffffff" result="whiteInk" />
        <feComposite in="whiteInk" in2="lines" operator="in" />
      </filter>
    </defs>
  </svg>;
});
