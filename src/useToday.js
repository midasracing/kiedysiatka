import { useEffect, useState } from 'react';
import { dateKey } from './data.js';
import { NOW } from './dateUtils.js';

// Use local calendar midnight, not a fixed 24-hour duration (DST).
export default function useToday() {
  const [today, setToday] = useState(() => dateKey(NOW()));
  useEffect(() => {
    let timer;
    function update() {
      window.clearTimeout(timer);
      setToday(dateKey(NOW()));
      const next = new Date();
      next.setHours(24, 0, 0, 50);
      timer = window.setTimeout(update, Math.max(50, next.getTime() - Date.now()));
    }
    update();
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pageshow', update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pageshow', update);
    };
  }, []);
  return today;
}
