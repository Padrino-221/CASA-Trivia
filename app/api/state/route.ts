import { buildSnapshot } from '@/lib/state';
import { renderState } from '@/lib/render-state';
import { route, json, HttpError } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req, user) => {
  const requested = req.nextUrl.searchParams.get('quiz');
  const snapshot = await buildSnapshot(requested && /^\d+$/.test(requested) ? requested : null);
  if (!snapshot) throw new HttpError(404, 'Quiz not found.');
  return json(renderState(snapshot, user));
});
