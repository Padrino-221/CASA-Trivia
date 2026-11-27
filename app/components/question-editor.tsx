'use client';
import { useEffect, useRef, useState } from 'react';
import { IconDeviceFloppy, IconX } from '@tabler/icons-react';
import Dropdown from './dropdown';

export type QuestionDraft = {
  id?: string;
  prompt: string;
  scripture_reference: string;
  options: string[];
  correct_index: number;
  marks: number;
  wrong_penalty: number;
  duration: number;
};

type Props = {
  initial: QuestionDraft;
  busy: boolean;
  error: string;
  onSave: (draft: QuestionDraft) => Promise<boolean>;
  onClose: () => void;
};

/**
 * A native modal <dialog>: showModal() already traps focus and restores it on
 * close, so no manual Tab handling is needed.
 */
export default function QuestionEditor({ initial, busy, error, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<QuestionDraft>(initial);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    element.scrollTop = 0;
    element.querySelector<HTMLTextAreaElement>('textarea')?.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      if (element.open) element.close();
    };
  }, []);

  const update = (patch: Partial<QuestionDraft>) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <dialog
      ref={dialog}
      className="question-dialog"
      id="question-editor-modal"
      aria-labelledby="question-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section className="card editor" id="question-editor">
        <div className="card-top">
          <h2 id="question-editor-title">{draft.id ? 'Edit question' : 'New question'}</h2>
          <button
            className="quiet icon-button"
            type="button"
            disabled={busy}
            aria-label="Close question editor"
            onClick={onClose}
          >
            <IconX size={20} aria-hidden="true" />
          </button>
        </div>
        <form
          id="question-form"
          onSubmit={async (event) => {
            event.preventDefault();
            await onSave(draft);
          }}
        >
          <label>
            Question
            <textarea
              autoFocus
              required
              maxLength={2000}
              value={draft.prompt}
              onChange={(event) => update({ prompt: event.target.value })}
              placeholder="Ask about a Bible person, place, event, or teaching"
            />
          </label>
          <details className="optional-field">
            <summary>Scripture reference (optional)</summary>
            <label>
              Bible passage and translation
              <input
                maxLength={200}
                value={draft.scripture_reference}
                onChange={(event) => update({ scripture_reference: event.target.value })}
                placeholder="Book, chapter:verse, and translation"
              />
              <small className="reference-help">
                Shown to players after the question closes. Include the translation when wording matters.
              </small>
            </label>
          </details>
          <div className="option-inputs">
            {draft.options.map((option, index) => (
              <label key={index}>
                Option {String.fromCharCode(65 + index)}
                <input
                  required
                  maxLength={500}
                  value={option}
                  onChange={(event) =>
                    update({
                      options: draft.options.map((value, position) =>
                        position === index ? event.target.value : value,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <div className="form-row">
            <Dropdown
              label="Correct answer"
              value={String(draft.correct_index)}
              disabled={busy}
              options={draft.options.map((_, index) => ({
                value: String(index),
                label: `Option ${String.fromCharCode(65 + index)}`,
              }))}
              onChange={(value) => update({ correct_index: Number(value) })}
            />
            <label>
              First correct answer marks
              <input
                type="number"
                required
                min={1}
                max={10000}
                value={draft.marks}
                onChange={(event) => update({ marks: Number(event.target.value) })}
              />
            </label>
            <label>
              Wrong-answer deduction
              <input
                type="number"
                required
                min={0}
                max={10000}
                value={draft.wrong_penalty}
                onChange={(event) => update({ wrong_penalty: Number(event.target.value) })}
              />
            </label>
            <label>
              Time (seconds)
              <input
                type="number"
                required
                min={5}
                max={3600}
                value={draft.duration}
                onChange={(event) => update({ duration: Number(event.target.value) })}
              />
            </label>
          </div>
          <div className="actions modal-actions">
            <button type="button" className="secondary" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              <IconDeviceFloppy size={17} aria-hidden="true" />
              {busy ? 'Saving…' : 'Save question'}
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
