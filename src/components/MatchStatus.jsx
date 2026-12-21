import { memo } from 'react';
import { feedDateKey, isFinished, isLive } from '../data.js';
import './MatchStatus.css';

const labels = { scheduled: 'Zaplanowany', live: 'Na żywo', finished: 'Zakończony', missing: 'Brak wyniku' };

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
    {label}
  </span>;
});
