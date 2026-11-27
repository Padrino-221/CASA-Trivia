import { db } from '@/lib/db';
import { route, json } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(
  async () => {
    await db.query('SELECT 1');
    return json({ ok: true, time: new Date().toISOString() });
  },
  { auth: 'none' },
);
