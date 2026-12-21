import { memo, useState } from 'react';
import { ChevronLeft, ArrowUpRight } from 'lucide-react';
import { feedDateKey, fromKey, isFinished, isLive } from '../data.js';
import { broadcastLinks } from '../broadcasts.js';
import TeamLogo from '../components/TeamLogo.jsx';
import { matchClub } from '../matchBranding.js';
import './MatchDetailPage.css';

// Low-angle broadcast court: one consistent projected plane, with an
// 18 x 9 playing rectangle, 3 m attack lines and a net anchored to its
// centre line. Static SVG artwork, independent of the score and entrance.
const Court = memo(function Court() {
  // Both edges of the net are projected between the same two posts.
  const mesh = Array.from({ length: 11 }, (_, i) => {
    const t = (i + 1) / 12;
    const x = 218 - 28 * t;
    const y = 39 + 76 * t;
    return <path key={i} d={`M${x} ${y}v${17 + 5 * t}`} />;
  });
  return <svg className="vh-court-drawing" viewBox="0 16 400 174" aria-hidden="true" focusable="false">
    {/* A shallow, rounded platform with a visible front and side edge. */}
    <path d="M58 78H374Q379 78 381 84L393 173Q395 183 385 185H15Q5 185 5 176L52 85Q54 78 58 78Z" fill="#432322" />
    <path d="M58 75H374Q378 75 380 81L391 169Q393 176 384 177H15Q5 177 9 169L52 82Q54 75 58 75Z" fill="#75514a" />
    <path d="M60 79H373L386 170H14Z" fill="#68423c" />
    {/* Muted sports-floor colour; the perimeter remains a separate free zone. */}
    <path d="M72 88H360L363 166H21Z" fill="#ae5741" />
    <path d="M72 88H216L192 166H21Z" fill="#b76049" />
    <g fill="none" stroke="#f8eee0" strokeWidth="1.45" strokeLinejoin="round">
      <path data-court-line="boundary" d="M72 88H360L363 166H21Z" />
      <path data-court-line="attack" d="M168 88L135 166M264 88L249 166" />
      <path data-court-line="centre" d="M216 88L192 166" />
    </g>
    {/* Rear and front posts extend beyond the sidelines, never float above them. */}
    <path d="M218 83V37" stroke="#d4cbc0" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M218 39L190 115L190 137L218 56Z" fill="#211614" fillOpacity=".42" />
    <g fill="none" stroke="#f3e8d9" strokeWidth=".6" opacity=".67">
      {mesh}
      <path d="M218 44.7L190 122.3M218 50.3L190 129.7" />
    </g>
    <g fill="none" strokeLinecap="round">
      <path d="M218 39L190 115" stroke="#fff5e7" strokeWidth="2.7" />
      <path d="M218 56L190 137" stroke="#e1d5c6" strokeWidth="1" />
      <path d="M190 172V112" stroke="#e9dfd4" strokeWidth="3.1" />
    </g>
    <path d="M190 172L198 172" stroke="#412522" strokeWidth="1.2" strokeLinecap="round" />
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
        {!scored && <h1 className="vh-match-detail__kickoff">{match.time || '–:–'}</h1>}
        <div className="vh-match-detail__teams">
          <Team club={home}/>
          <Team club={away}/>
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
