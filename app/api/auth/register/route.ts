import { hash, argon2id } from 'argon2';
import { db } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { route, json, HttpError, readBody, clientIp } from '@/lib/api';
import { credentialsSchema } from '@/lib/schemas';
import { rateBump, rateCount } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Accounts one network may create inside the rolling window. */
const MAX_SIGNUPS_PER_NETWORK = 100;

export const POST = route(
  async (req) => {
    const input = await readBody(req, credentialsSchema);
    const networkKey = `register-ip:${clientIp(req)}`;

    if ((await rateCount(networkKey)) >= MAX_SIGNUPS_PER_NETWORK) {
      throw new HttpError(429, 'Too many sign-ups from this network. Try again in 15 minutes.');
    }

    const passwordHash = await hash(input.password, { type: argon2id });
    const inserted = await db
      .query("INSERT INTO users(username, password_hash, role) VALUES($1, $2, 'player') RETURNING id::text", [
        input.username,
        passwordHash,
      ])
      .catch((error: unknown) => {
        if ((error as { code?: string }).code === '23505') throw new HttpError(409, 'That username is already taken.');
        throw error;
      });
    const account = inserted.rows[0] as { id: string };

    await rateBump(networkKey);
    await createSession(account.id);
    return json({ ok: true });
  },
  { auth: 'none' },
);
