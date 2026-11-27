import { route } from '@/lib/api';
import { subscribe } from '@/lib/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Server-sent events carrying the same payload as `/api/state`. The browser
 * keeps one connection and the server evaluates each quiz once per tick; the
 * client falls back to polling if the stream cannot be established.
 */
export const GET = route(async (req, user) => {
  // Persistent subscriptions outlive serverless invocations. The existing
  // browser fallback polls /api/state instead on Vercel.
  if (process.env.VERCEL) {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
  const requested = req.nextUrl.searchParams.get('quiz');
  const quiz = requested && /^\d+$/.test(requested) ? requested : null;
  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const write = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          close();
        }
      };
      const unsubscribe = subscribe({ user, quiz, send: write });
      const heartbeat = setInterval(() => write(': keep-alive\n\n'), 20000);
      (heartbeat as { unref?: () => void }).unref?.();

      function close() {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        req.signal.removeEventListener('abort', close);
        try {
          controller.close();
        } catch {
          // The stream is already closed or errored.
        }
      }

      cleanup = close;
      req.signal.addEventListener('abort', close);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});
