import { route, json, readBody } from '@/lib/api';
import { quizTitleSchema } from '@/lib/schemas';
import { withCurrentQuiz } from '@/lib/quiz';
import { publish } from '@/lib/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Archives the running quiz (closing any live question) and opens a fresh one. */
export const POST = route(
  async (req) => {
    const { title } = await readBody(req, quizTitleSchema);

    await withCurrentQuiz(async (client, quiz) => {
      await client.query(
        'UPDATE activations SET closed_at = LEAST(deadline, clock_timestamp()) WHERE quiz_id = $1 AND closed_at IS NULL',
        [quiz.id],
      );
      await client.query('UPDATE quizzes SET archived_at = clock_timestamp() WHERE id = $1', [quiz.id]);
      await client.query('INSERT INTO quizzes(title) VALUES($1)', [title]);
    });

    publish();
    return json({ ok: true });
  },
  { auth: 'master' },
);
