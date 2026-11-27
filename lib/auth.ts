import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { hash, verify, argon2id } from 'argon2';
import { db } from './db';
import type { SessionUser } from './types';

export const SESSION_COOKIE = 'casa_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { rows } = await db.query(
    'SELECT u.id::text, u.username, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > clock_timestamp()',
    [digest(token)],
  );
  return (rows[0] as SessionUser | undefined) ?? null;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  await db.query(
    "INSERT INTO sessions(token_hash, user_id, expires_at) VALUES($1, $2, clock_timestamp() + interval '7 days')",
    [digest(token), userId],
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [digest(token)]);
  jar.delete(SESSION_COOKIE);
}

let dummyHash: Promise<string> | undefined;

/**
 * Unknown usernames skip the expensive password hash, which makes account
 * existence observable through response latency. Verifying against a throwaway
 * hash keeps the timing comparable.
 */
export async function equalizeTiming(password: string) {
  dummyHash ??= hash(randomBytes(16).toString('hex'), { type: argon2id });
  try {
    await verify(await dummyHash, password);
  } catch {
    // Timing equalization only; the caller reports the real failure.
  }
}
