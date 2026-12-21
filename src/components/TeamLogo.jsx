import { memo, useState } from 'react';

export default memo(function TeamLogo({ name, logo, className = '' }) {
  const [failedSource, setFailedSource] = useState(null);
  return <span className={'vh-team-logo ' + className}>
    {logo && failedSource !== logo
      ? <img key={logo} src={logo} alt="" loading="lazy" decoding="async" onError={() => setFailedSource(logo)} />
      : <span className="team-mark" aria-hidden="true">
          {String(name || '?').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?'}
        </span>}
  </span>;
});
