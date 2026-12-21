import { memo } from 'react';
import { feedDateKey, isFinished, isLive } from '../data.js';
import scheduled from '../assets/status-scheduled.svg';
import live from '../assets/status-live.svg';
import finished from '../assets/status-finished.svg';
import './MatchStatus.css';

const artwork = { scheduled, live, finished };
const labels = { scheduled: 'Zaplanowany', live: 'NA ŻYWO', finished: 'Zakończony', missing: 'Brak wyniku' };

export function matchStatusKind(match, todayKey) {
  if (isLive(match)) return 'live';
  if (isFinished(match)) return 'finished';
  if (match.status === 'scheduled' && feedDateKey(match.date) < todayKey) return 'missing';
  return 'scheduled';
}

export default memo(function MatchStatus({ match, todayKey }) {
  const kind = matchStatusKind(match, todayKey);
  const label = labels[kind];
  return <span className="vh-match-status" data-status={kind}>
    {artwork[kind] ? <>
      <img className="vh-match-status__art" src={artwork[kind]} alt="" aria-hidden="true" />
      <span className="vh-match-status__accessible">{label}</span>
    </> : label}
  </span>;
});
