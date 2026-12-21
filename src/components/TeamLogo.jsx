import { memo, useState } from 'react';

export default memo(function TeamLogo({ name, logo, className = '' }) {
  const [failedSource, setFailedSource] = useState(null);
  const source = JSON.stringify([name, logo]);
  const initials = String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  // Flat lettering and open logomarks should remain solid white rather
  // than becoming thin, hollow characters. Detailed shields use line art.
  const solidMark = /(?:modena|vero volley monza|rana verona|bogdanka)/i.test(name || '');
  return <span className={'vh-team-logo ' + className} data-crest-ink={solidMark ? 'solid' : 'outline'}>
    {logo && failedSource !== source ? <img src={logo} alt="" loading="lazy" decoding="async" onError={() => setFailedSource(source)} /> : <span className="team-mark" aria-hidden="true">{initials || '?'}</span>}
  </span>;
});
