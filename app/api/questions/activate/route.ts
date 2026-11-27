import { route, json, HttpError, readBody } from '@/lib/api';
import { idSchema } from '@/lib/schemas';
import { withCurrentQuiz } from '@/lib/quiz';
import { publish } from '@/lib/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(
  async (req) => {
    const input = await readBody(req, idSchema);

    await withCurrentQuiz(async (client, quiz) => {
      const running = await client.query('SELECT id FROM activations WHERE quiz_id = $1 AND closed_at IS NULL', [
        quiz.id,
      ]);
      if (running.rowCount) throw new HttpError(409, 'Close the current question first.');

      const result = await client.query(
        `INSERT INTO activations(question_id, quiz_id, started_at, deadline)
         SELECT id, quiz_id, t.now, t.now + duration * interval '1 second'
         FROM questions CROSS JOIN (SELECT clock_timestamp() AS now) t
         WHERE id = $1 AND quiz_id = $2
         RETURNING id`,
        [input.id, quiz.id],
      );
      if (!result.rowCount) throw new HttpError(404, 'Question not found.');
    });

    publish();
    return json({ ok: true });
  },
  { auth: 'master' },
);
