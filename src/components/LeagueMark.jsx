import { memo, useState } from 'react';
import marks from '../leagueMarks.json';
import './LeagueMark.css';

const base = import.meta.env.BASE_URL;
export default memo(function LeagueMark({ league }) {
  const entry = marks[league.id];
  const src = entry?.file ? base + 'league-marks/' + entry.file : entry?.source;
  const [failed, setFailed] = useState(null);
  return src && failed !== src
    ? <img className="vh-league-mark" src={src} alt={league.short} decoding="async" onError={() => setFailed(src)} />
    : <span className="vh-league-mark-name">{league.short}</span>;
});
