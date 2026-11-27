'use client';
import Countdown from './countdown';
import type { ActiveQuestion } from '@/lib/types';

type Props = {
  active: ActiveQuestion | null;
  open: boolean;
  busy: boolean;
  offset: number;
  onClose: () => void;
};

export default function ActivationPanel({ active, open, busy, offset, onClose }: Props) {
  return (
    <section className="card activation-panel">
      <div className="card-top">
        <div>
          <span className="eyebrow">CURRENT QUESTION</span>
          <h2>{active ? (open ? 'Question is live' : 'Last question closed') : 'No question is live'}</h2>
        </div>
        {active && <Countdown deadline={active.deadline} offset={offset} />}
      </div>
      {active ? (
        <>
          <p className="activation-prompt">{active.prompt}</p>
          <div className="activation-actions">
            <span className="muted">
              {open
                ? 'Players are answering. New questions can be prepared below.'
                : 'Activate a draft from the question lineup below.'}
            </span>
            {open && (
              <button className="secondary" disabled={busy} onClick={onClose}>
                End question early
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="muted">
          Create a question, then select Activate in the lineup to start the countdown for all players.
        </p>
      )}
    </section>
  );
}
