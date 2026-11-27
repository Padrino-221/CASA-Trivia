import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="shell">
      <main>
        <div className="card empty">
          <h2>This page does not exist</h2>
          <p>CASA Trivia lives at the site root. Check the address, then try again.</p>
          <Link className="primary" href="/">
            Go to the quiz
          </Link>
        </div>
      </main>
    </div>
  );
}
