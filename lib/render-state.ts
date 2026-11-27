import type { ActiveQuestion, QuestionRow, QuizSummary, SessionUser, Standing, StatePayload } from './types';

export type ActiveSnapshot = {
  id: string;
  prompt: string;
  options: string[];
  marks: number;
  wrong_penalty: number;
  deadline: string;
  closed_at: string | null;
  correct_index: number;
  scripture_reference: string;
};

export type Snapshot = {
  serverTime: string;
  quizzes: QuizSummary[];
  quiz: QuizSummary;
  active: ActiveSnapshot | null;
  answers: { user_id: string; option_index: number; points: number }[];
  questions: QuestionRow[];
  leaderboard: Standing[];
};

export function isOpen(active: ActiveSnapshot | null, serverTime: string): boolean {
  if (!active || active.closed_at) return false;
  return new Date(active.deadline).getTime() > new Date(serverTime).getTime();
}

/**
 * Builds one player's view of a shared snapshot. Answer keys and the Scripture
 * reference stay out of the payload entirely while the question is open, so a
 * player cannot read the solution from the network response.
 */
export function renderState(snapshot: Snapshot, user: SessionUser): StatePayload {
  const open = isOpen(snapshot.active, snapshot.serverTime);
  const revealSolution = user.role === 'master' || !open;

  let active: ActiveQuestion | null = null;
  if (snapshot.active) {
    const mine = snapshot.answers.find((answer) => answer.user_id === user.id);
    active = {
      id: snapshot.active.id,
      prompt: snapshot.active.prompt,
      options: snapshot.active.options,
      marks: snapshot.active.marks,
      wrong_penalty: snapshot.active.wrong_penalty,
      deadline: snapshot.active.deadline,
      open,
      ...(revealSolution
        ? { correct_index: snapshot.active.correct_index, scripture_reference: snapshot.active.scripture_reference }
        : {}),
      answer: mine ? { option_index: mine.option_index, ...(open ? {} : { points: mine.points }) } : null,
    };
  }

  return {
    user,
    quiz: snapshot.quiz,
    quizzes: snapshot.quizzes,
    active,
    ...(user.role === 'master' ? { questions: snapshot.questions } : {}),
    leaderboard: snapshot.leaderboard,
    standing: snapshot.leaderboard.find((row) => row.id === user.id) ?? null,
    playerCount: snapshot.leaderboard.length,
    serverTime: snapshot.serverTime,
  };
}
