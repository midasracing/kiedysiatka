import { memo, useState } from 'react';
import { ChevronLeft, ArrowUpRight } from 'lucide-react';
import { feedDateKey, fromKey, isFinished, isLive } from '../data.js';
import { broadcastLinks } from '../broadcasts.js';
import TeamLogo from '../components/TeamLogo.jsx';
import { matchClub } from '../matchBranding.js';
import './MatchDetailPage.css';

// A slight lateral offset exposes the net in the low projection.
const Court = memo(function Court() {
  return <svg className="vh-court-drawing" viewBox="0 0 400 134" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="court-apron" x2="0" y2="1">
        <stop stopColor="#42898e" />
        <stop offset="1" stopColor="#195057" />
      </linearGradient>
      <linearGradient id="court-wood" x2="0" y2="1">
        <stop stopColor="#ea9a5d" />
        <stop offset="1" stopColor="#b55331" />
      </linearGradient>
      <pattern id="court-boards" width="12" height="8" patternUnits="userSpaceOnUse">
        <path fill="#fff" opacity=".035" d="M0 0H6V8H0Z" />
      </pattern>
    </defs>
    <path fill="#102d32" d="M5 122H395V125Q395 130 389 130H11Q5 130 5 125Z" />
    <path fill="url(#court-apron)" d="M37 62H365Q370 62 372 67L394 119Q398 126 389 126H11Q2 126 6 119L30 67Q32 62 37 62Z" />
    <path fill="url(#court-wood)" d="M54 66H348L373 118H27Z" />
    <path fill="url(#court-boards)" d="M54 66H348L373 118H27Z" />
    <path fill="rgb(var(--match-home-rgb))" d="M36 66H54L27 118H14Z" />
    <path fill="rgb(var(--match-away-rgb))" d="M348 66H366L386 118H373Z" />
    <path fill="#fff3cd" opacity=".12" d="M156 66H254L253 118H137Z" />
    <g fill="none" stroke="#fff9ec" strokeWidth="1.4" strokeLinejoin="round">
      <path data-court-line="boundary" d="M54 66H348L373 118H27Z" />
      <path data-court-line="attack" d="M156 66L137 118M254 66L253 118" />
      <path data-court-line="centre" d="M205 66L195 118" />
    </g>
    <path d="M206 63H212L204 121H194Z" fill="#482318" opacity=".16" />
    <g stroke="#fff" strokeLinecap="round">
      <path d="M206 63V33L194 86V121" strokeWidth="2" fill="none" />
      <path d="M206 33L194 86V99L206 45Z" fill="#14202c" opacity=".65" strokeWidth=".65" />
      <path d="M206 39L194 92M203 47V57M200 60V71M197 73V84" opacity=".55" strokeWidth=".6" />
    </g>
    {/* Decorative rally motif, independent of possession and match data. */}
    <path d="M96 94Q200 -70 304 94" fill="none" stroke="#ffbc78" strokeWidth="3"
      strokeDasharray=".5 6" strokeLinecap="round" />
    <g transform="translate(200 12) rotate(-22)">
      <circle r="9" fill="#ffcf48" stroke="#fff" strokeWidth="1.2" />
      <path id="ball-panel" d="M0 0Q-3 -4 0 -8.7Q3 -8 5 -7Q1 -6 0 0" fill="#173970" />
      <use href="#ball-panel" transform="rotate(120)" />
      <use href="#ball-panel" transform="rotate(240)" />
    </g>
    {[76, 324].map(x => <g key={x} transform={`translate(${x} 94)`}>
      <path d={x === 76 ? "M0 -88V0H20" : "M0 -88V0H-20"} stroke="white" opacity=".8" fill="none" />
      <ellipse rx="12" ry="5" fill="#23160e" opacity=".35" />
      <ellipse rx="7" ry="3" fill={x === 76 ? 'rgb(var(--match-home-rgb))' : 'rgb(var(--match-away-rgb))'} stroke="#fff" />
    </g>)}
  </svg>;
});
function Team({ club }) {
  const { name, logo, fallback } = club;
  const [failed, setFailed] = useState(null);
  return <div className="vh-match-detail__team">
    {logo && failed !== logo
      ? <span className="vh-team-logo"><img key={logo} src={logo} alt="" decoding="async" onError={() => setFailed(logo)} /></span>
      : <TeamLogo name={name} logo={fallback} />}
    <strong>{name}</strong>
  </div>;
}
function statusLabel(match, todayKey) {
  if (isLive(match)) return 'Na żywo';
  if (isFinished(match)) return 'Zakończony';
  if (match.status === 'scheduled' && feedDateKey(match.date) < todayKey) return 'Brak wyniku';
  return 'Zaplanowany';
}
const displayScore = value => value == null || value === '' ? '–' : String(value);
function SetCount({ side, value }) {
  return <span className={`vh-match-detail__score-${side}`}>
    {displayScore(value)}
    <span className="vh-match-detail__ticks" aria-hidden="true">
      {[1, 2, 3].map(n => <i key={n} data-won={value >= n} />)}
    </span>
  </span>;
}
export default function MatchDetailPage({ match, roster = [], logos, todayKey, loading, onBack }) {
  const date = match && fromKey(feedDateKey(match.date));
  const live = match && isLive(match);
  const finished = match && isFinished(match);
  const scored = live || finished;
  const sets = Array.isArray(match?.set_scores) ? match.set_scores : [];
  const streams = broadcastLinks(match);
  const channels = Array.isArray(match?.broadcast) ? match.broadcast : match?.broadcast ? [match.broadcast] : [];
  const venue = [match?.venue?.name, match?.venue?.city].filter(Boolean).join(' · ');
  const info = Boolean(venue || channels.length || match?.round != null || match?.phase || streams.length);
  const home = matchClub(match, roster, 'home', logos);
  const away = matchClub(match, roster, 'away', logos);
  return <main id="match-content" className="vh-match-detail" aria-label="Strona meczu"
    style={match ? { '--match-home-rgb': home.rgb, '--match-away-rgb': away.rgb } : undefined}
    data-club-colors={match ? 'true' : undefined}>
    <header className="vh-match-detail__header">
      <button type="button" className="vh-match-detail__back" onClick={onBack} aria-label="Wróć do meczów"><ChevronLeft size={24} aria-hidden="true"/> Mecze</button>
      {match && <span className="vh-match-detail__league">{match.leagueName || match.competition}</span>}
    </header>
    {!match ? <p role="status" className="vh-match-detail__empty">{loading ? 'Wczytywanie meczu…' : 'Nie znaleziono meczu.'}</p> : <>
      <section className="vh-match-detail__hero" aria-label={match.home + ' – ' + match.away}>
        <div className="vh-match-detail__meta">
          <span>{date ? date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }) : match.date}</span>
        </div>
        <div className="vh-match-detail__teams">
          <Team club={home} />
          <div className="vh-match-detail__board">
            {scored ? <h1 className="vh-match-detail__score" aria-label={`Wynik w setach: ${displayScore(match.home_sets)} do ${displayScore(match.away_sets)}`} aria-live="polite">
              <SetCount side="home" value={match.home_sets} />
              <SetCount side="away" value={match.away_sets} />
            </h1> : <h1 className="vh-match-detail__kickoff">{match.time || '–:–'}</h1>}
            <span className={live ? 'vh-match-detail__live' : ''}>{statusLabel(match, todayKey)}</span>
            {live && match.current_points != null && <strong aria-label="Aktualny set" aria-live="polite">{String(match.current_points)}</strong>}
          </div>
          <Team club={away} />
        </div>
        <div className="vh-match-detail__court"><Court /></div>
      </section>
      {sets.length > 0 && <section className="vh-match-detail__section" aria-label="Wyniki setów">
        <h2>Sety</h2>
        <div className="vh-match-detail__sets">{sets.map((set, i) => <div key={i}><span>SET {i + 1}</span><strong>{set}</strong></div>)}</div>
      </section>}
      {info && <section className="vh-match-detail__section">
        <h2>Informacje o meczu</h2>
        <dl className="vh-match-detail__info">
          {venue && <><dt>Hala</dt><dd>{venue}</dd></>}
          {match.round != null && <><dt>Kolejka</dt><dd>{match.round}</dd></>}
          {match.phase && <><dt>Faza</dt><dd>{match.phase}</dd></>}
          {channels.length > 0 && <><dt>Transmisja</dt><dd>{channels.join(', ')}</dd></>}
        </dl>
        {streams.map(url => <a key={url} className="vh-match-detail__stream" href={url} target="_blank" rel="noopener noreferrer">{finished ? 'Nagranie' : 'Transmisja'} · YouTube <ArrowUpRight size={16}/></a>)}
      </section>}
    </>}
  </main>;
}
