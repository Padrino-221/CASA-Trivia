'use client';
import { IconCheck } from '@tabler/icons-react';
import Countdown from './countdown';
import type { ActiveQuestion } from '@/lib/types';

type Props = {
  active: ActiveQuestion | null;
  historical: boolean;
  open: boolean;
  selected: number | null;
  busy: boolean;
  offset: number;
  onSelect: (index: number) => void;
  onSubmit: () => void;
};

export default function QuestionCard({ active, historical, open, selected, busy, offset, onSelect, onSubmit }: Props) {
  return (
    <section className="card question-card">
      <div className="card-top">
        <span className="eyebrow">
          {historical
            ? 'FROM THE ARCHIVE'
            : open
              ? '● LIVE QUESTION'
              : active
                ? 'QUESTION CLOSED'
                : 'READY WHEN YOU ARE'}
        </span>
        {active && <Countdown deadline={active.deadline} offset={offset} />}
      </div>
      {active ? (
        <>
          <span className="points-tag">
            UP TO {active.marks} CORRECT · −{active.wrong_penalty} WRONG
          </span>
          <p className="scoring-rule">
            First correct answer earns {active.marks} points. Each following correct answer earns 1 point less, down to
            zero.
          </p>
          <h2>{active.prompt}</h2>
          <div className="answers">
            {active.options.map((option, index) => {
              const chosen = active.answer?.option_index === index;
              const correct = !open && active.correct_index === index;
              return (
                <button
                  key={index}
                  aria-pressed={selected === index || chosen}
                  disabled={!open || !!active.answer || busy || historical}
                  className={`answer ${selected === index || chosen ? 'selected ' : ''}${correct ? 'correct' : ''}`.trim()}
                  onClick={() => onSelect(index)}
                >
                  <span>{String.fromCharCode(65 + index)}</span>
                  {option}
                  {chosen && (
                    <b aria-label="Your answer">
                      <IconCheck size={17} aria-hidden="true" />
                    </b>
                  )}
                  {correct && <b>Correct</b>}
                </button>
              );
            })}
          </div>
          {active.scripture_reference && (
            <p className="scripture-reference">
              <strong>Scripture reference</strong> {active.scripture_reference}
            </p>
          )}
          <div className="submit-row">
            {active.answer ? (
              <p className={!open && Number(active.answer.points) < 0 ? 'deduction-feedback' : 'success'}>
                <IconCheck size={17} aria-hidden="true" /> Answer locked in.
                {!open &&
                  ` ${
                    Number(active.answer.points) < 0
                      ? `You lost ${Math.abs(active.answer.points ?? 0)} points.`
                      : `You earned ${active.answer.points ?? 0} points.`
                  }`}
              </p>
            ) : open ? (
              <>
                <span>Choose one answer, then submit.</span>
                <button className="primary" disabled={selected === null || busy || historical} onClick={onSubmit}>
                  Submit answer
                </button>
              </>
            ) : (
              <p>Time’s up. The next question is on its way.</p>
            )}
          </div>
        </>
      ) : (
        <div className="empty">
          <h2>Waiting for the next question</h2>
          <p>The quiz master is getting things ready. Your next question will appear here automatically.</p>
        </div>
      )}
    </section>
  );
}
