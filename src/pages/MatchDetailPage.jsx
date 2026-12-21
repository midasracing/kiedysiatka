import { memo } from 'react';
import { ChevronLeft, ArrowUpRight } from 'lucide-react';
import { feedDateKey, fromKey, isFinished, isLive, normalizeName } from '../data.js';
import { broadcastLinks } from '../broadcasts.js';
import TeamLogo from '../components/TeamLogo.jsx';
import './MatchDetailPage.css';

// Static vector court. The long axis runs left–right, with a shallow
// perspective and a slightly oblique net so both halves remain visible.
// No WebGL, canvas, animation loop, or simulated player positions.
const Court = memo(function Court() {
  const mesh = Array.from({ length: 10 }, (_, i) => {
    const t = (i + 1) / 11;
    const x = 218 - 20 * t;
    const y = 31 + 96 * t;
    return <path key={i} d={`M${x} ${y}v36`} />;
  });
  return <svg className="vh-court-drawing" viewBox="0 0 400 220" aria-hidden="true" focusable="false">
    <path d="M66 103 368 103 394 207 5 207Z" fill="#42100e" />
    <path d="M74 107 363 107 383 196 17 196Z" fill="#962e26" />
    <path d="M74 107 218.5 107 200 196 17 196Z" fill="#a53429" />
    <path d="M5 207 394 207 394 213 5 213Z" fill="#2b0a09" />
    <g fill="none" stroke="#f6eee5" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M74 107 363 107 383 196 17 196Z"/>
      <path d="M170.3 107 139 196M266.7 107 261 196M218.5 107 200 196"/>
    </g>
    <path d="M218 31 198 127 198 163 218 67Z" fill="#170c0c" fillOpacity=".42" />
    <g fill="none" stroke="#f6eee5" strokeWidth=".55" opacity=".55">
      {mesh}
      <path d="M218 40 198 136M218 49 198 145M218 58 198 154"/>
    </g>
    <g stroke="#f6eee5" fill="none" strokeLinecap="round">
      <path d="M218 107V28M198 196V124" strokeWidth="2.4"/>
      <path d="M218 31 198 127" strokeWidth="2.6"/>
      <path d="M218 67 198 163" strokeWidth=".8"/>
    </g>
  </svg>;
});
function Team({ name, logo }) {
  return <div className="vh-match-detail__team">
    <TeamLogo name={name} logo={logo} />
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
export default function MatchDetailPage({ match, logos, todayKey, loading, onBack }) {
  const date = match && fromKey(feedDateKey(match.date));
  const live = match && isLive(match);
  const finished = match && isFinished(match);
  const scored = live || finished;
  const sets = Array.isArray(match?.set_scores) ? match.set_scores : [];
  const streams = broadcastLinks(match);
  const channels = Array.isArray(match?.broadcast) ? match.broadcast : match?.broadcast ? [match.broadcast] : [];
  const venue = [match?.venue?.name, match?.venue?.city].filter(Boolean).join(' · ');
  const info = Boolean(venue || channels.length || match?.round != null || match?.phase || streams.length);
  return <main id="match-content" className="vh-match-detail" aria-label="Strona meczu">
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
        {!scored && <h1 className="vh-match-detail__kickoff">{match.time || '–:–'}</h1>}
        <div className="vh-match-detail__teams">
          <Team name={match.home} logo={logos.get(normalizeName(match.home))}/>
          <Team name={match.away} logo={logos.get(normalizeName(match.away))}/>
        </div>
        <div className="vh-match-detail__court">
          <Court />
          {scored && <div className="vh-match-detail__floor-score" aria-label={`Wynik w setach: ${displayScore(match.home_sets)} do ${displayScore(match.away_sets)}`} aria-live="polite">
            <span className="vh-match-detail__score-home">{displayScore(match.home_sets)}</span>
            <span className="vh-match-detail__score-away">{displayScore(match.away_sets)}</span>
          </div>}
        </div>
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
