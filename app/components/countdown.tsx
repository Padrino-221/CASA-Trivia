'use client';
import { useEffect, useState } from 'react';
import { IconClock } from '@tabler/icons-react';

/**
 * Owns its own 250ms tick so the countdown never re-renders the whole page.
 * Server pushes drive the authoritative open/closed state.
 */
export default function Countdown({ deadline, offset }: { deadline: string; offset: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = Math.max(0, Math.ceil((new Date(deadline).getTime() - now - offset) / 1000));
  return (
    <span className={`timer${remaining > 0 && remaining <= 5 ? ' urgent' : ''}`}>
      <IconClock size={15} aria-hidden="true" /> {remaining > 0 ? `${remaining}s` : 'Closed'}
    </span>
  );
}
