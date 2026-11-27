import { destroySession } from '@/lib/auth';
import { route, json } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async () => {
  await destroySession();
  return json({ ok: true });
});
