import React from 'react';
import { feedDateKey } from '../data.js';
import { FeedWarning, FeedFreshness, LoadingCards } from '../components/UiPrimitives.jsx';
import { MatchGroups } from '../components/MatchCards.jsx';

const HomePage = React.memo(function HomePage({ todayKey, feeds, matches, loading, errors, refresh, logos, onOpenMatch }) {
  const allMatches = matches;
  const today = todayKey;
  const todayMatches = allMatches.filter(match => feedDateKey(match.date) === today);
  const upcoming = allMatches.filter(match => feedDateKey(match.date) >= today).slice(0, 3);
  const featured = todayMatches.length ? todayMatches : upcoming;
  return <>
    <FeedWarning errors={errors} refresh={refresh} />
    {loading && !Object.keys(feeds).length ? <LoadingCards /> : <MatchGroups todayKey={todayKey} compact matches={featured} logos={logos} onOpenMatch={onOpenMatch} emptyMessage="Nie mamy jeszcze zaplanowanych spotkań w pobranych danych." />}

    <FeedFreshness feeds={feeds} />
  </>;
});
export default HomePage;
