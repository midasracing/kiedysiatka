import { memo, useState } from 'react';
import { ChevronLeft, ArrowUpRight } from 'lucide-react';
import { feedDateKey, fromKey, isFinished, isLive } from '../data.js';
import { broadcastLinks } from '../broadcasts.js';
import TeamLogo from '../components/TeamLogo.jsx';
import { matchClub } from '../matchBranding.js';
import './MatchDetailPage.css';

// A slight lateral offset exposes the net in the low projection.
const Court = memo(function Court() {
  return <svg className="vh-court-drawing" viewBox="0 0 400 124" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="court-apron" x2="0" y2="1">
        <stop stopColor="#4da8aa" />
        <stop offset="1" stopColor="#267477" />
      </linearGradient>
      <linearGradient id="court-wood" x2="0" y2="1">
        <stop stopColor="#efa46e" />
        <stop offset="1" stopColor="#cb623c" />
      </linearGradient>
      <linearGradient id="court-edge">
        <stop stopColor="#103432" />
        <stop offset=".5" stopColor="#215250" />
        <stop offset="1" stopColor="#103432" />
      </linearGradient>
    </defs>
    {/* The three-metre lines divide both sidelines into thirds. */}
    <path fill="url(#court-edge)" d="M4 111H396V114Q396 119 389 119H11Q4 119 4 114Z" />
    <path fill="url(#court-apron)" d="M39 46H373Q379 46 380 51L395 108Q398 115 389 115H11Q2 115 5 108L32 51Q35 46 39 46Z" />
    <path fill="url(#court-wood)" d="M52 51H366L373 107H15Z" />
    <path fill="#fff3cd" opacity=".12" d="M157 51H261L254 107H134Z" />
    <g fill="none" stroke="#fff9ec" strokeWidth="1.5" strokeLinejoin="round">
      <path data-court-line="boundary" d="M52 51H366L373 107H15Z" />
      <path data-court-line="attack" d="M157 51L134 107M261 51L254 107" />
      <path data-court-line="centre" d="M209 51L194 107" />
    </g>
    {/* Project the two club positions onto their respective halves. */}
    {[76, 324].map(x => <g key={x} transform={`translate(${x} 77)`}>
      <ellipse rx="11" ry="4" fill="#662d21" opacity=".3" />
      <ellipse rx="6" ry="2.4" fill="#fff" />
      <path d="M0 0V-63" stroke="#fff" strokeWidth="1.25" opacity=".8" />
    </g>)}
    <path d="M210 47H219L206 110H193Z" fill="#482318" opacity=".1" />
    <path d="M210 47V14" stroke="#d4e5e6" strokeWidth="2" />
    <path d="M210 14L193 70V86L210 28Z" fill="#192126" opacity=".54" />
    <g stroke="#fff" strokeWidth=".65" opacity=".66">
      <path d="M210 21L193 78M207 24V38M204 34V48M201 44V59M198 54V69M195 63V79" />
      <path d="M210 28L193 86" />
    </g>
    <path d="M210 14L193 70" stroke="#fffcf4" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M193 70V110" stroke="#ecf1ee" strokeWidth="2.4" strokeLinecap="round" />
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
          <span className={live ? 'vh-match-detail__live' : ''}>{statusLabel(match, todayKey)}</span>
        </div>
        <div className="vh-match-detail__teams">
          <Team club={home} />
          {scored ? <h1 className="vh-match-detail__score" aria-label={`Wynik w setach: ${displayScore(match.home_sets)} do ${displayScore(match.away_sets)}`} aria-live="polite">
            <span className="vh-match-detail__score-home">{displayScore(match.home_sets)}</span>
            <span className="vh-match-detail__score-away">{displayScore(match.away_sets)}</span>
          </h1> : <h1 className="vh-match-detail__kickoff">{match.time || '–:–'}</h1>}
          <Team club={away} />
        </div>
        <div className="vh-match-detail__court"><Court /></div>
        {live && match.current_points != null && <div className="vh-match-detail__points"><span>Aktualny set</span><strong aria-live="polite">{String(match.current_points)}</strong></div>}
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
