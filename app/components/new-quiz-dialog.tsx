'use client';
import { useEffect, useRef, useState } from 'react';
import { IconPlayerPlay, IconX } from '@tabler/icons-react';

type Props = {
  busy: boolean;
  error: string;
  onConfirm: (title: string) => Promise<boolean>;
  onClose: () => void;
};

export default function NewQuizDialog({ busy, error, onConfirm, onClose }: Props) {
  const [title, setTitle] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      if (element.open) element.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="question-dialog"
      id="new-quiz-dialog"
      aria-labelledby="new-quiz-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section className="card editor">
        <div className="card-top">
          <h2 id="new-quiz-title">Start a new quiz</h2>
          <button
            className="quiet icon-button"
            type="button"
            disabled={busy}
            aria-label="Close new quiz dialog"
            onClick={onClose}
          >
            <IconX size={20} aria-hidden="true" />
          </button>
        </div>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            await onConfirm(title.trim());
          }}
        >
          <p>
            The current quiz is archived with its questions, answers, and standings. Any live question closes
            immediately. Past quizzes stay available in your history.
          </p>
          <label>
            Quiz title
            <input
              required
              autoFocus
              maxLength={100}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="For example: Sunday Evening Quiz"
            />
          </label>
          <div className="actions modal-actions">
            <button type="button" className="secondary" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button className="primary" disabled={busy || !title.trim()}>
              <IconPlayerPlay size={16} aria-hidden="true" />
              {busy ? 'Starting…' : 'Start new quiz'}
            </button>
          </div>
          {error && (
            <p className="editor-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>
    </dialog>
  );
}
