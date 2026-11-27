'use client';
import Link from 'next/link';
import { IconBook2, IconChartBar, IconListDetails, IconLogout } from '@tabler/icons-react';
import type { StatePayload } from '@/lib/types';

type Props = {
  state: StatePayload;
  view: 'questions' | 'results';
  busy: boolean;
  onView: (view: 'questions' | 'results') => void;
  onSignOut: () => void;
};

export default function Sidebar({ state, view, busy, onView, onSignOut }: Props) {
  return (
    <aside className="app-sidebar">
      <Link className="sidebar-brand" href="/" aria-label="CASA Bible Trivia home">
        <span className="logo-mark" aria-hidden="true">
          <IconBook2 size={21} />
        </span>
        <span>
          <strong>CASA</strong>
          <small>Bible trivia</small>
        </span>
      </Link>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Quiz master workspace">
        <button
          className={view === 'questions' ? 'active' : ''}
          aria-current={view === 'questions' ? 'page' : undefined}
          onClick={() => onView('questions')}
        >
          <IconListDetails size={19} aria-hidden="true" />
          Questions
        </button>
        <button
          className={view === 'results' ? 'active' : ''}
          aria-current={view === 'results' ? 'page' : undefined}
          onClick={() => onView('results')}
        >
          <IconChartBar size={19} aria-hidden="true" />
          Results
        </button>
      </nav>
      <div className="sidebar-quiz">
        <span>Current quiz</span>
        <strong>{state.quiz.title}</strong>
        <small>
          {state.questions?.length ?? 0} questions · {state.playerCount} players
        </small>
      </div>
      <div className="sidebar-account">
        <span className="account-avatar" aria-hidden="true">
          {state.user.username.charAt(0).toUpperCase()}
        </span>
        <div>
          <strong>{state.user.username}</strong>
          <small>Quiz master</small>
        </div>
        <button className="quiet" disabled={busy} onClick={onSignOut}>
          <IconLogout size={17} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
