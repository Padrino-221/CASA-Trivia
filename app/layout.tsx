import type { Metadata, Viewport } from 'next';
import '@fontsource/englebert/400.css';
import '@fontsource-variable/inter-tight/index.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'CASA Bible Trivia — Grow in the Word. Together.',
  description:
    'Explore the Bible through live trivia. Answer Scripture-based questions, learn together, and follow the leaderboard.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#edf0ed' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script src="/browser-recovery.js" defer />
        {children}
      </body>
    </html>
  );
}
