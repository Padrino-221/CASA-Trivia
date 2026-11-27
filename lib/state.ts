import { db } from './db';
import { rankScores } from './ranking';
import type { QuestionRow, QuizSummary } from './types';
import type { Snapshot } from './render-state';

const QUIZ_COLUMNS = 'id::text AS id, title, created_at, archived_at';

/**
 * One consistent read of everything a quiz view needs. The active question's
 * answers are loaded too, so the cost stays one query set per quiz rather than
 * one per connected client.
 */
export async function buildSnapshot(requestedQuizId: string | null): Promise<Snapshot | null> {
  const client = await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');

    const quizzes = (await client.query(`SELECT ${QUIZ_COLUMNS} FROM quizzes ORDER BY id DESC LIMIT 100`))
      .rows as QuizSummary[];
    const quiz = requestedQuizId
      ? quizzes.find((row) => row.id === requestedQuizId)
      : quizzes.find((row) => !row.archived_at);
    if (!quiz) {
      await client.query('ROLLBACK');
      return null;
    }

    const { rows } = await client.query<{ now: string }>('SELECT clock_timestamp()::text AS now');
    const serverTime = rows[0].now;

    const latest = (
      await client.query(
        `SELECT a.id::text AS id, a.deadline::text AS deadline, a.closed_at::text AS closed_at,
                q.prompt, q.options, q.marks, q.wrong_penalty, q.correct_index, q.scripture_reference
         FROM activations a JOIN questions q ON q.id = a.question_id
         WHERE a.quiz_id = $1 ORDER BY a.id DESC LIMIT 1`,
        [quiz.id],
      )
    ).rows[0];

    const answers = latest
      ? (
          await client.query(
            'SELECT user_id::text AS user_id, option_index, points FROM answers WHERE activation_id = $1',
            [latest.id],
          )
        ).rows
      : [];

    const scores = (
      await client.query(
        `SELECT u.id::text AS id, u.username,
                COUNT(a.id)::int AS attempted,
                COUNT(a.id) FILTER (WHERE a.option_index = scored_question.correct_index)::int AS correct,
                COUNT(a.id) FILTER (WHERE a.option_index <> scored_question.correct_index)::int AS incorrect,
                COALESCE(SUM(a.points), 0)::int AS points,
                COALESCE(SUM(CASE WHEN a.option_index = scored_question.correct_index THEN a.response_ms ELSE 0 END), 0)::float8 AS response_ms
         FROM users u
         LEFT JOIN answers a ON a.user_id = u.id
           AND a.activation_id IN (SELECT id FROM activations WHERE quiz_id = $1 AND (closed_at IS NOT NULL OR deadline <= $2::timestamptz))
         LEFT JOIN activations scored_activation ON scored_activation.id = a.activation_id
         LEFT JOIN questions scored_question ON scored_question.id = scored_activation.question_id
         WHERE u.role = 'player'
         GROUP BY u.id`,
        [quiz.id, serverTime],
      )
    ).rows;

    const questions = (
      await client.query(
        `SELECT q.id::text AS id, q.prompt, q.options, q.correct_index, q.marks, q.wrong_penalty, q.duration,
                q.scripture_reference, a.id::text AS activation_id
         FROM questions q LEFT JOIN activations a ON a.question_id = q.id
         WHERE q.quiz_id = $1 ORDER BY q.id`,
        [quiz.id],
      )
    ).rows as QuestionRow[];

    await client.query('COMMIT');

    return {
      serverTime,
      quizzes,
      quiz,
      active: latest ?? null,
      answers,
      questions,
      leaderboard: rankScores(scores),
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
