export type Role = 'master' | 'player';

export type SessionUser = { id: string; username: string; role: Role };

export type QuizSummary = {
  id: string;
  title: string;
  created_at: string;
  archived_at: string | null;
};

export type ActiveQuestion = {
  id: string;
  prompt: string;
  options: string[];
  marks: number;
  wrong_penalty: number;
  deadline: string;
  open: boolean;
  /** Present for quiz masters and once the question has closed. */
  correct_index?: number;
  /** Present for quiz masters and once the question has closed. */
  scripture_reference?: string;
  answer: { option_index: number; points?: number } | null;
};

export type QuestionRow = {
  id: string;
  prompt: string;
  options: string[];
  correct_index: number;
  marks: number;
  wrong_penalty: number;
  duration: number;
  scripture_reference: string;
  activation_id: string | null;
};

export type LeaderboardRow = {
  id: string;
  username: string;
  points: number;
  response_ms: number;
  attempted: number;
  correct: number;
  incorrect: number;
};

export type Standing = LeaderboardRow & { position: number };

export type StatePayload = {
  user: SessionUser;
  quiz: QuizSummary;
  quizzes: QuizSummary[];
  active: ActiveQuestion | null;
  questions?: QuestionRow[];
  leaderboard: Standing[];
  standing: Standing | null;
  playerCount: number;
  serverTime: string;
};
