import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().trim().min(1, 'DATABASE_URL is required (a PostgreSQL connection string).'),
  APP_ORIGIN: z.url('APP_ORIGIN must be an absolute URL such as https://quiz.example.com.').optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  PG_POOL_MAX: z.coerce.number().int().min(1).max(100).default(process.env.VERCEL ? 3 : 10),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/**
 * Validation is lazy so that `next build` and tooling that merely import a
 * server module do not require a reachable database. The first real use fails
 * loudly instead of silently connecting to a local default socket.
 */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  cached = parsed.data;
  return cached;
}
