'use client';
import Link from 'next/link';
import { IconBook2, IconLogout } from '@tabler/icons-react';
import type { SessionUser } from '@/lib/types';

type Props = {
  user: SessionUser | null;
  view: 'questions' | 'results';
  busy: boolean;
  onSignOut: () => void;
};

export default function Topbar({ user, view, busy, onSignOut }: Props) {
  const master = user?.role === 'master';
  return (
    <header className="topbar">
      <Link className="brand" href="/" aria-label="CASA Bible Trivia home">
        <span className="brand-icon" aria-hidden="true">
          <IconBook2 size={21} />
        </span>{' '}
        CASA<span className="brand-light">Bible trivia</span>
      </Link>
      {master && (
        <div className="breadcrumb">
          Workspace <span>/</span> {view === 'questions' ? 'Questions' : 'Results'}
        </div>
      )}
      <div className="header-right">
        {user ? (
          <>
            <span className="role-badge">
              {master ? 'Quiz master' : 'Player'} · {user.username}
            </span>
            <button className="quiet" disabled={busy} onClick={onSignOut}>
              <IconLogout size={17} aria-hidden="true" />
              Sign out
            </button>
          </>
        ) : (
          <span>Bible knowledge. Shared together.</span>
        )}
      </div>
    </header>
  );
}
