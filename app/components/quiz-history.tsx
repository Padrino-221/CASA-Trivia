'use client';
import type { QuizSummary } from '@/lib/types';

type Props = {
  quizzes: QuizSummary[];
  currentQuizId: string;
  selectedId: string;
  busy: boolean;
  onSelect: (id: string) => void;
};

export default function QuizHistory({ quizzes, currentQuizId, selectedId, busy, onSelect }: Props) {
  return (
    <section className="card quiz-history">
      <div className="card-top">
        <h2>Quiz history</h2>
        <span className="tag">{quizzes.length} QUIZZES</span>
      </div>
      <p className="muted">Open an archived quiz to review its leaderboard, questions, and answers.</p>
      <ul className="history-list">
        {quizzes.map((quiz) => {
          const isCurrent = quiz.id === currentQuizId;
          return (
            <li key={quiz.id}>
              <button
                type="button"
                className={`history-item${quiz.id === selectedId ? ' active' : ''}`}
                aria-pressed={quiz.id === selectedId}
                disabled={busy}
                onClick={() => onSelect(quiz.id)}
              >
                <strong>{quiz.title}</strong>
                <small>
                  {isCurrent ? 'Current quiz' : 'Archived'} · {new Date(quiz.created_at).toLocaleDateString()}
                </small>
              </button>
            </li>
          );
        })}
      </ul>
      {quizzes.length >= 100 && <p className="fine">Showing the 100 most recent quizzes.</p>}
    </section>
  );
}
