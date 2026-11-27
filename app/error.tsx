'use client';
import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="shell">
      <main>
        <div className="card empty">
          <h2>Something went wrong</h2>
          <p>The page could not finish loading. Your account and quiz data are safe.</p>
          <button className="primary" onClick={reset}>
            Try again
          </button>
        </div>
      </main>
    </div>
  );
}
