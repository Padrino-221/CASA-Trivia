import type { PoolClient } from 'pg';
import { db } from './db';
import { HttpError } from './api';
import type { QuizSummary } from './types';

/**
 * Every quiz mutation runs in one transaction that locks the current quiz row,
 * so activation, closure, reset and submissions keep a single consistent order.
 * Questions that passed their deadline are materialized as closed first.
 */
export async function withCurrentQuiz<T>(work: (client: PoolClient, quiz: QuizSummary) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT id::text, title, created_at, archived_at FROM quizzes WHERE archived_at IS NULL FOR UPDATE',
    );
    const quiz = rows[0] as QuizSummary | undefined;
    if (!quiz) throw new HttpError(409, 'No current quiz.');
    await client.query(
      'UPDATE activations SET closed_at = deadline WHERE quiz_id = $1 AND closed_at IS NULL AND deadline <= clock_timestamp()',
      [quiz.id],
    );
    const result = await work(client, quiz);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
