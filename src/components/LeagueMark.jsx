import { memo, useState } from 'react';
import marks from '../leagueMarks.json';
import japanMark from '../assets/sv-league.svg';
import './LeagueMark.css';

const base = import.meta.env.BASE_URL;
export default memo(function LeagueMark({ league }) {
  const entry = marks[league.id];
  const src = league.id === 'japan' && entry?.localAsset === 'sv-league.svg'
    ? japanMark : entry?.file ? base + 'league-marks/' + entry.file : entry?.source;
  const [failed, setFailed] = useState(null);
  if (!src || failed === src) return <span className="vh-league-mark-name">{league.short}</span>;
  const regional = entry.role === 'regional';
  const showName = regional || league.id === 'italy' || (league.id === 'japan' && entry?.variant !== 'horizontal');
  return <span className={'vh-league-identity' + (regional ? ' is-regional' : '')} data-league-mark={league.id}>
    <img className="vh-league-mark" src={src} alt={showName ? '' : league.short} decoding="async" onError={() => setFailed(src)} />
    {showName && <span className="vh-league-mark-name">{league.short}</span>}
  </span>;
});
