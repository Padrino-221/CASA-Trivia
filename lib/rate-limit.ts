import { db } from './db';

const WINDOW_SQL = "clock_timestamp() - interval '15 minutes'";

/** Current failure count inside the rolling window, 0 when the window expired. */
export async function rateCount(key: string): Promise<number> {
  const { rows } = await db.query(
    `SELECT CASE WHEN window_start < ${WINDOW_SQL} THEN 0 ELSE attempts END AS attempts
     FROM auth_attempts WHERE key = $1`,
    [key],
  );
  return Number(rows[0]?.attempts ?? 0);
}

/** Record one attempt, restarting the window when the previous one expired. */
export async function rateBump(key: string): Promise<number> {
  const { rows } = await db.query(
    `INSERT INTO auth_attempts(key, attempts, window_start) VALUES($1, 1, clock_timestamp())
     ON CONFLICT(key) DO UPDATE SET
       attempts = CASE WHEN auth_attempts.window_start < ${WINDOW_SQL} THEN 1 ELSE auth_attempts.attempts + 1 END,
       window_start = CASE WHEN auth_attempts.window_start < ${WINDOW_SQL} THEN clock_timestamp() ELSE auth_attempts.window_start END
     RETURNING attempts`,
    [key],
  );
  return Number(rows[0].attempts);
}

/** A successful authentication clears the failure budget for that account. */
export async function rateClear(key: string): Promise<void> {
  await db.query('DELETE FROM auth_attempts WHERE key = $1', [key]);
}
