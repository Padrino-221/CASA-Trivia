import { route, json, HttpError, readBody } from '@/lib/api';
import { answerSchema } from '@/lib/schemas';
import { withCurrentQuiz } from '@/lib/quiz';
import { publish } from '@/lib/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, user) => {
  if (user.role !== 'player') throw new HttpError(403, 'Only players can submit answers.');
  const input = await readBody(req, answerSchema);

  await withCurrentQuiz(async (client, quiz) => {
    const result = await client.query(
      `INSERT INTO answers(activation_id, user_id, option_index, submitted_at, response_ms, points)
       SELECT a.id, $1, $2, t.now, GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (t.now - a.started_at)) * 1000))::bigint,
              CASE WHEN q.correct_index = $2 THEN
                GREATEST(0, q.marks - (SELECT COUNT(*)::int FROM answers previous
                           WHERE previous.activation_id = a.id AND previous.option_index = q.correct_index))
                ELSE -q.wrong_penalty END
       FROM activations a
       JOIN questions q ON q.id = a.question_id
       CROSS JOIN LATERAL (SELECT clock_timestamp() AS now) t
       WHERE a.id = $3 AND a.quiz_id = $4 AND a.closed_at IS NULL AND a.deadline > t.now
       RETURNING id`,
      [user.id, input.option_index, input.activation_id, quiz.id],
    );
    if (!result.rowCount) throw new HttpError(409, 'This question has closed.');
  });

  publish();
  return json({ ok: true });
});
