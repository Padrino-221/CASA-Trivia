import { route, json, HttpError, readBody } from '@/lib/api';
import { questionSchema } from '@/lib/schemas';
import { withCurrentQuiz } from '@/lib/quiz';
import { publish } from '@/lib/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(
  async (req) => {
    const question = await readBody(req, questionSchema);

    await withCurrentQuiz(async (client, quiz) => {
      if (question.id) {
        const result = await client.query(
          `UPDATE questions
           SET prompt = $1, options = $2, correct_index = $3, marks = $4, duration = $5,
               scripture_reference = $6, wrong_penalty = $7
           WHERE id = $8 AND quiz_id = $9 AND NOT EXISTS(SELECT 1 FROM activations WHERE question_id = questions.id)`,
          [
            question.prompt,
            JSON.stringify(question.options),
            question.correct_index,
            question.marks,
            question.duration,
            question.scripture_reference,
            question.wrong_penalty,
            question.id,
            quiz.id,
          ],
        );
        if (!result.rowCount) throw new HttpError(409, 'Activated questions cannot be edited.');
        return;
      }
      await client.query(
        `INSERT INTO questions(quiz_id, prompt, options, correct_index, marks, duration, scripture_reference, wrong_penalty)
         VALUES($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          quiz.id,
          question.prompt,
          JSON.stringify(question.options),
          question.correct_index,
          question.marks,
          question.duration,
          question.scripture_reference,
          question.wrong_penalty,
        ],
      );
    });

    publish();
    return json({ ok: true });
  },
  { auth: 'master' },
);
