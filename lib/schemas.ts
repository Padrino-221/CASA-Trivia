import { z } from 'zod';

export const credentialsSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/, 'Usernames use 3–24 letters, numbers, or underscores.'),
  password: z
    .string()
    .min(10, 'Passwords must contain at least 10 characters.')
    .max(128, 'Passwords are limited to 128 characters.'),
});

export const questionSchema = z.object({
  id: z.string().regex(/^\d+$/).optional(),
  prompt: z.string().trim().min(1, 'A question prompt is required.').max(2000),
  options: z.array(z.string().trim().min(1, 'Every option needs text.').max(500)).length(4),
  correct_index: z.number().int().min(0).max(3),
  marks: z.number().int().min(1).max(10000),
  wrong_penalty: z.number().int().min(0).max(10000).default(1),
  duration: z.number().int().min(5).max(3600),
  scripture_reference: z.string().trim().max(200).default(''),
});

export const answerSchema = z.object({
  activation_id: z.string().regex(/^\d+$/),
  option_index: z.number().int().min(0).max(3),
});

export const quizTitleSchema = z.object({ title: z.string().trim().min(1, 'A quiz title is required.').max(100) });

export const idSchema = z.object({ id: z.string().regex(/^\d+$/) });

export type QuestionInput = z.input<typeof questionSchema>;
