import { verify } from 'argon2';
import { db } from '@/lib/db';
import { createSession, equalizeTiming } from '@/lib/auth';
import { route, json, HttpError, readBody } from '@/lib/api';
import { credentialsSchema } from '@/lib/schemas';
import { rateBump, rateClear, rateCount } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FAILURES = 20;

export const POST = route(
  async (req) => {
    const input = await readBody(req, credentialsSchema);
    const key = `login:${input.username}`;

    if ((await rateCount(key)) >= MAX_FAILURES) {
      throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
    }

    const { rows } = await db.query('SELECT id::text, password_hash FROM users WHERE username = $1', [input.username]);
    const account: { id: string; password_hash: string } | undefined = rows[0];

    if (!account) {
      await equalizeTiming(input.password);
      await rateBump(key);
      throw new HttpError(401, 'Invalid username or password.');
    }
    if (!(await verify(account.password_hash, input.password))) {
      await rateBump(key);
      throw new HttpError(401, 'Invalid username or password.');
    }

    // Only failures consume the budget, so ordinary sign-ins cannot lock anyone out.
    await rateClear(key);
    await createSession(account.id);
    return json({ ok: true });
  },
  { auth: 'none' },
);
