import { memo, useState } from 'react';
import { ChevronLeft, ArrowUpRight } from 'lucide-react';
import { feedDateKey, fromKey, isFinished, isLive } from '../data.js';
import { broadcastLinks } from '../broadcasts.js';
import TeamLogo from '../components/TeamLogo.jsx';
import { matchClub } from '../matchBranding.js';
import './MatchDetailPage.css';

// Every depth line uses the same projection. Centre x = 200 - (y - 90) / 4.
const Court = memo(function Court() {
  return <svg className="vh-court-drawing" viewBox="0 18 400 116" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="court-apron" x2="0" y2="1">
        <stop stopColor="#28516b" />
        <stop offset="1" stopColor="#102039" />
      </linearGradient>
      <linearGradient id="court-floor" x2="0" y2="1">
        <stop stopColor="#187fa6" />
        <stop offset="1" stopColor="#114777" />
      </linearGradient>
      <linearGradient id="court-front" x2="0" y2="1">
        <stop stopColor="#25b6be" />
        <stop offset="1" stopColor="#087e99" />
      </linearGradient>
      <linearGradient id="court-rim">
        <stop stopColor="#386587" />
        <stop offset=".5" stopColor="#92dbf1" />
        <stop offset="1" stopColor="#386587" />
      </linearGradient>
    </defs>
    <g transform="translate(9 0)">
      <path fill="#091427" d="M5 122H377V125Q377 130 371 130H11Q5 130 5 125Z" />
      <path fill="url(#court-apron)" stroke="url(#court-rim)" strokeWidth=".7"
        d="M48 58H368Q373 58 374 63L376 119Q378 126 371 126H11Q3 126 6 119L41 63Q44 58 48 58Z" />
      {/* Each attack line is one third of the way from the centre to the end line. */}
      <g stroke="#e0faff" strokeWidth="1.25" strokeLinejoin="round">
        <polygon data-court-line="boundary" fill="url(#court-floor)" points="54,62 360,62 367,118 19,118" />
        <polygon data-court-line="attack" fill="url(#court-front)" points="156,62 258,62 251,118 135,118" />
        <line data-court-line="centre" x1="207" y1="62" x2="193" y2="118" />
      </g>
      <g data-court-net="" strokeLinecap="round">
        <line x1="208" y1="58" x2="208" y2="27" stroke="#d8eff8" strokeWidth="2" />
        <path d="M208 27L192 86V101L208 40Z" fill="#081826" fillOpacity=".75" stroke="#c7e4f1" strokeWidth=".7" />
        <path d="M208 33.5L192 93.5M204 42V55M200 57V70M196 72V86" stroke="#dcecf4" strokeWidth=".65" />
        <path d="M208 27L192 86" stroke="#fff" strokeWidth="1.8" />
        <line x1="192" y1="122" x2="192" y2="86" stroke="#eefaff" strokeWidth="2.4" />
      </g>
    </g>
    {[76, 324].map(x => <g key={x} transform={`translate(${x} 94)`}>
      <path d="M0 -69V0" stroke="white" opacity=".8" fill="none" />
      <ellipse rx="12" ry="5" fill="#041327" opacity=".35" />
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
