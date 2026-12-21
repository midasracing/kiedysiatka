import { memo, useState } from 'react';
import marks from '../leagueMarks.json';
import './LeagueMark.css';

const base = import.meta.env.BASE_URL;
export default memo(function LeagueMark({ league }) {
  const entry = marks[league.id];
  const src = entry?.file ? base + 'league-marks/' + entry.file : entry?.source;
  const [failed, setFailed] = useState(null);
  if (!src || failed === src) return <span className="vh-league-mark-name">{league.short}</span>;
  const regional = entry.role === 'regional';
  const showName = regional || league.id === 'italy' || (league.id === 'japan' && entry?.variant !== 'horizontal');
  const japanStacked = league.id === 'japan' && entry.variant === 'stacked';
  return <span className={'vh-league-identity' + (regional ? ' is-regional' : '')} data-league-mark={league.id}>
    {japanStacked
      ? <span className="vh-league-mark-symbol" aria-hidden="true">
          <img className="vh-league-mark" src={src} alt="" decoding="async" onError={() => setFailed(src)} />
        </span>
      : <img className="vh-league-mark" src={src} alt={showName ? '' : league.short} decoding="async" onError={() => setFailed(src)} />}
    {showName && <span className="vh-league-mark-name">{league.short}</span>}
  </span>;
});
