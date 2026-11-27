import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { currentUser } from './auth';
import { isAllowedOrigin } from './origin';
import type { SessionUser } from './types';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type AuthMode = 'none' | 'user' | 'master';

/**
 * Wraps a route handler with the cross-cutting rules every endpoint shares:
 * origin checking and body-size limits for mutations, session/master checks,
 * and one consistent error mapping.
 */
export function route(
  handler: (req: NextRequest, user: SessionUser) => Promise<Response>,
  { auth = 'user' as AuthMode } = {},
) {
  return async function handle(req: NextRequest): Promise<Response> {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        if (
          !isAllowedOrigin(
            req.headers.get('origin'),
            req.headers.get('host'),
            req.nextUrl.protocol,
            process.env.APP_ORIGIN,
          )
        ) {
          throw new HttpError(403, 'Request origin is not allowed.');
        }
        if (Number(req.headers.get('content-length') || 0) > 20000) throw new HttpError(413, 'Request too large.');
      }
      let user: SessionUser | null = null;
      if (auth !== 'none') {
        user = await currentUser();
        if (!user) throw new HttpError(401, 'Please sign in.');
        if (auth === 'master' && user.role !== 'master') throw new HttpError(403, 'Quiz master access required.');
      }
      return await handler(req, user as SessionUser);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/**
 * Socket-level failures and PostgreSQL's "cannot connect" family mean the
 * database is down or still starting, which is an availability problem rather
 * than a bad request.
 */
const UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  '08001',
  '08006',
  '57P03',
  '53300',
]);

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  if (error instanceof ZodError) {
    return json({ error: error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ') }, 400);
  }
  if (error instanceof SyntaxError) return json({ error: 'Invalid request.' }, 400);
  const code = (error as { code?: string }).code ?? '';
  if (UNAVAILABLE_CODES.has(code)) {
    console.error(`Database unavailable (${code}):`, (error as Error).message);
    return json({ error: 'The quiz database is unavailable. Try again in a moment.' }, 503);
  }
  if (code === '23505') return json({ error: 'That record already exists.' }, 409);
  if (code === '23503' || code === '23514') return json({ error: 'The database rejected that request.' }, 400);
  console.error(error);
  return json({ error: 'The server could not complete this request. Try again shortly.' }, 500);
}

export async function readBody<T>(req: NextRequest, schema: { parse: (value: unknown) => T }): Promise<T> {
  return schema.parse(await req.json());
}

/** Client address for coarse abuse limits; proxies must set these headers. */
export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || 'local';
}
