import React, { useId, useState } from 'react';
import { ArrowRight, ChevronRight, Clock3 } from 'lucide-react';
import { LEAGUES, dateKey, feedDateKey, fromKey, isFinished, isLive, normalizeName } from '../data.js';
import { NOW } from '../dateUtils.js';
import { broadcastLinks } from '../broadcasts.js';
import { AnimatedSets } from './ScheduleMotion.jsx';
import { ScoreValue } from './MatchMotion.jsx';
import TeamLogo from './TeamLogo.jsx';
import LeagueMark from './LeagueMark.jsx';
import MatchStatus from './MatchStatus.jsx';
import { matchCardMeta } from '../matchCardMeta.js';
import { matchCardColors } from '../matchCardColors.js';
import './MatchCards.css';
import { EmptyState } from './UiPrimitives.jsx';

const MatchCard = React.memo(function MatchCard({ match, logos, todayKey, compact = false, onOpenMatch, showLeagueName = true }) {
  const [expanded, setExpanded] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const detailsId = useId();
  const infoId = useId();
  const meta = matchCardMeta(match, showLeagueName);
  const finished = isFinished(match);
  const score = finished || isLive(match);
  const homeWins = score && Number(match.home_sets) > Number(match.away_sets);
  const awayWins = score && Number(match.away_sets) > Number(match.home_sets);
  const scores = Array.isArray(match.set_scores) ? match.set_scores : [];
  const channels = Array.isArray(match.broadcast) ? match.broadcast : match.broadcast ? [match.broadcast] : [];
  const streams = broadcastLinks(match);
  const hasInfo = Boolean(match.round != null || match.venue || channels.length || match.phase || match.match_number || match.term_number || match.source_url);
  const verifiedPlsUrl = /^(https:\/\/www\.tauron(?:1)?liga\.pl\/games\/action\/show\/id\/\d+\/)/.test(match.source_url || '') ? match.source_url : null;
  return <article data-match-id={match.id || [match.leagueId, match.date, match.home, match.away].join(':')} className={'im-card vh-match vh-match-glass ' + (compact ? 'vh-match-compact' : '') + (onOpenMatch ? ' vh-match-openable' : '')} style={matchCardColors(match)}>
    {onOpenMatch && <button className="vh-match-open" type="button" aria-label={'Otwórz mecz: ' + match.home + ' – ' + match.away} onClick={() => onOpenMatch(match)} />}
    <div className="im-meta">
      {meta.length > 0 && <span className="im-meta-label">{meta.join(' · ')}</span>}
      <MatchStatus match={match} todayKey={todayKey} />
    </div>
    <div className="vh-match-glass__body">
      <div className="vh-match-glass__team">
        <TeamLogo name={match.home} logo={logos.get(normalizeName(match.home))} className="im-logo" />
        <span className={'im-name ' + (homeWins ? 'win' : '')}>{match.home}</span>
      </div>
      <div className="vh-match-glass__center">
        {score ? <div className="vh-match-glass__score" aria-label="Wynik w setach">
          <ScoreValue className={'im-pts ' + (awayWins ? 'lose' : '')} value={match.home_sets ?? '–'} />
          <span className="vh-match-glass__colon" aria-hidden="true">:</span>
          <ScoreValue className={'im-pts ' + (homeWins ? 'lose' : '')} value={match.away_sets ?? '–'} />
        </div> : <span className="im-time">{match.time || '–:–'}</span>}
      </div>
      <div className="vh-match-glass__team">
        <TeamLogo name={match.away} logo={logos.get(normalizeName(match.away))} className="im-logo" />
        <span className={'im-name ' + (awayWins ? 'win' : '')}>{match.away}</span>
      </div>
    </div>
    {(score || match.time || hasInfo) && <div className="vh-match-footer">
      <span><Clock3 size={14} /> {match.time || 'Godzina nieustalona'}</span>
      {streams.map(url => <a key={url} className="vh-details-button" href={url} target="_blank" rel="noopener noreferrer">{finished ? 'Nagranie' : 'Transmisja'} · YouTube<ArrowRight size={15} /></a>)}
      {scores.length > 0 && <button className="vh-details-button" onClick={() => setExpanded(current => !current)} type="button" aria-expanded={expanded} aria-controls={detailsId}>{expanded ? 'Ukryj sety' : 'Pokaż sety'}<ChevronRight size={15} className={expanded ? 'vh-rotate' : ''} /></button>}
      {onOpenMatch ? <button className="vh-details-button vh-match-info-button" onClick={() => onOpenMatch(match)} type="button">Informacje o meczu<ChevronRight size={15} /></button> : hasInfo && <button className="vh-details-button vh-match-info-button" onClick={() => setInfoOpen(value => !value)} type="button" aria-expanded={infoOpen} aria-controls={infoId}>{infoOpen ? 'Ukryj informacje' : 'Informacje o meczu'}<ChevronRight size={15} className={infoOpen ? 'vh-rotate' : ''} /></button>}
      {isLive(match) && match.current_points && <span>Aktualny set: <ScoreValue className="vh-live-points" value={String(match.current_points)} /></span>}
    </div>}
    {scores.length > 0 && <AnimatedSets scores={scores} expanded={expanded} detailsId={detailsId} />}
    {hasInfo && infoOpen && <div id={infoId} className="vh-match-information" role="region" aria-label="Informacje o meczu">
      <dl>
        {match.round != null && <><dt>Kolejka</dt><dd>{match.round}</dd></>}
        {match.phase && <><dt>Faza</dt><dd>{match.phase}</dd></>}
        {match.venue?.name && <><dt>Hala</dt><dd>{match.venue.name}</dd></>}
        {(match.venue?.address || match.venue?.city) && <><dt>Lokalizacja</dt><dd>{[match.venue.address, match.venue.city].filter(Boolean).join(', ')}</dd></>}
        {channels.length > 0 && <><dt>Transmisja</dt><dd>{channels.join(', ')}</dd></>}
        {match.match_number && <><dt>Numer meczu</dt><dd>{match.match_number}</dd></>}
        {match.term_number != null && <><dt>Termin PLS</dt><dd>{match.term_number}</dd></>}
      </dl>
      {verifiedPlsUrl && <a href={verifiedPlsUrl} target="_blank" rel="noopener noreferrer">Oficjalna karta meczu w PLS</a>}
    </div>}
  </article>;
});

const formatMatchDate = value => {
  const parsed = fromKey(feedDateKey(value));
  return parsed ? parsed.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : value;
};

export function MatchGroups({ matches, logos, todayKey = dateKey(NOW()), emptyMessage, compact = false, showLeagueHeading = true, showDates = false, onOpenMatch }) {
  if (!matches.length) return <EmptyState title="Brak meczów" message={emptyMessage || 'Na razie nie ma spotkań spełniających te kryteria.'} />;
  const groups = LEAGUES.map(league => ({ league, matches: matches.filter(match => match.leagueId === league.id) })).filter(group => group.matches.length);
  return <div className="vh-match-groups">{groups.map(group => <section key={group.league.id}>
    {showLeagueHeading && <h3 className="im-league"><LeagueMark league={group.league} /><span className="vh-count">{group.matches.length}</span></h3>}
    {group.matches.map((match, index) => <React.Fragment key={group.league.id + ':' + (match.id ?? [match.date, match.time || '', match.home, match.away].join('|'))}>
      {showDates && (index === 0 || match.date !== group.matches[index - 1].date) &&
        <h3 className="vh-match-date-heading" data-match-date={feedDateKey(match.date)}>{formatMatchDate(match.date)}</h3>}
      <MatchCard todayKey={todayKey} match={match} logos={logos} compact={compact} onOpenMatch={onOpenMatch} showLeagueName={!showLeagueHeading} />
    </React.Fragment>)}
  </section>)}</div>;
}
