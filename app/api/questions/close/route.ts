import { route, json } from '@/lib/api';
import { withCurrentQuiz } from '@/lib/quiz';
import { publish } from '@/lib/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(
  async () => {
    await withCurrentQuiz(async (client, quiz) => {
      await client.query(
        'UPDATE activations SET closed_at = clock_timestamp() WHERE quiz_id = $1 AND closed_at IS NULL',
        [quiz.id],
      );
    });
    publish();
    return json({ ok: true });
  },
  { auth: 'master' },
);
