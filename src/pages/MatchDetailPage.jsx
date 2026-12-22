import { useState } from 'react';
import { ChevronLeft, ArrowUpRight } from 'lucide-react';
import { feedDateKey, fromKey, isFinished, isLive } from '../data.js';
import { broadcastLinks } from '../broadcasts.js';
import TeamLogo from '../components/TeamLogo.jsx';
import MatchStatus from '../components/MatchStatus.jsx';
import { matchClub } from '../matchBranding.js';
import informationMark from '../assets/match-information.svg';
import './MatchDetailPage.css';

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
            <MatchStatus match={match} todayKey={todayKey} />
            {live && match.current_points != null && <strong aria-label="Aktualny set" aria-live="polite">{String(match.current_points)}</strong>}
          </div>
          <Team club={away} />
        </div>
        <img className="vh-match-detail__court" src={`${import.meta.env.BASE_URL}court-matte.webp`}
          width="2172" height="580" alt="" decoding="async" />
      </section>
      {sets.length > 0 && <section className="vh-match-detail__section" aria-label="Wyniki setów">
        <h2>Sety</h2>
        <div className="vh-match-detail__sets">{sets.map((set, i) => <div key={i}><span>SET {i + 1}</span><strong>{set}</strong></div>)}</div>
      </section>}
      {info && <section className="vh-match-detail__section">
        <h2 className="vh-match-detail__info-title"><img src={informationMark} alt="Informacje o meczu" width="1930" height="258" decoding="async" /></h2>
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
