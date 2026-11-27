'use client';
import { IconPencil, IconPlayerPlay } from '@tabler/icons-react';
import type { QuestionRow } from '@/lib/types';

type Props = {
  questions: QuestionRow[];
  open: boolean;
  historical: boolean;
  busy: boolean;
  onEdit: (question: QuestionRow) => void;
  onActivate: (question: QuestionRow) => void;
};

export default function QuestionLineup({ questions, open, historical, busy, onEdit, onActivate }: Props) {
  return (
    <section className="card lineup-card" id="question-lineup">
      <div className="card-top">
        <h2>{historical ? 'Quiz questions' : 'Question lineup'}</h2>
        <span className="tag">{questions.length} QUESTIONS</span>
      </div>
      {!questions.length && (
        <p className="muted">{historical ? 'This quiz has no questions.' : 'Your questions will appear here.'}</p>
      )}
      {questions.map((question, index) => (
        <div className="lineup" key={question.id}>
          <span className="number">{String(index + 1).padStart(2, '0')}</span>
          <div>
            <strong>{question.prompt}</strong>
            <small>
              +{question.marks} correct · −{question.wrong_penalty} wrong · {question.duration}s ·{' '}
              {question.activation_id ? 'Played' : 'Draft'}
            </small>
            {historical && (
              <small className="lineup-answer">
                Answer: {String.fromCharCode(65 + question.correct_index)} · {question.options[question.correct_index]}
              </small>
            )}
            {historical && question.scripture_reference && <small>Scripture: {question.scripture_reference}</small>}
          </div>
          {!historical && !question.activation_id && (
            <div className="actions">
              <button className="quiet" disabled={busy} onClick={() => onEdit(question)}>
                <IconPencil size={16} aria-hidden="true" />
                Edit
              </button>
              <button className="secondary" disabled={busy || open} onClick={() => onActivate(question)}>
                <IconPlayerPlay size={16} aria-hidden="true" />
                Activate
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
