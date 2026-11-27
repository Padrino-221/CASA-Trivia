import { buildSnapshot } from './state';
import { renderState } from './render-state';
import type { Snapshot } from './render-state';
import type { SessionUser } from './types';

type Subscriber = { user: SessionUser; quiz: string | null; send: (chunk: string) => void };

type Bus = {
  subscribers: Set<Subscriber>;
  timer: ReturnType<typeof setInterval> | null;
  running: boolean;
};

const globalBus = globalThis as unknown as { casaBus?: Bus };
const bus: Bus = (globalBus.casaBus ??= { subscribers: new Set(), timer: null, running: false });

const TICK_MS = 1500;

function startTimer() {
  if (bus.timer) return;
  bus.timer = setInterval(() => void tick(), TICK_MS);
  (bus.timer as { unref?: () => void }).unref?.();
}

function stopTimer() {
  if (!bus.timer) return;
  clearInterval(bus.timer);
  bus.timer = null;
}

/**
 * One shared evaluation per quiz per tick feeds every connected browser, so a
 * full room costs the same database work as a single viewer instead of one
 * heavy aggregate per player every two seconds.
 */
async function tick() {
  if (bus.running || bus.subscribers.size === 0) return;
  bus.running = true;
  try {
    const groups = new Map<string, Subscriber[]>();
    for (const subscriber of bus.subscribers) {
      const group = groups.get(subscriber.quiz ?? '');
      if (group) group.push(subscriber);
      else groups.set(subscriber.quiz ?? '', [subscriber]);
    }

    for (const [quiz, subscribers] of groups) {
      let snapshot: Snapshot | null;
      try {
        snapshot = await buildSnapshot(quiz || null);
      } catch (error) {
        console.error('Live state refresh failed', error);
        continue;
      }
      if (!snapshot) continue;
      // Payloads are user-specific, so each frame is rendered per subscriber.
      for (const subscriber of subscribers) {
        if (!bus.subscribers.has(subscriber)) continue;
        try {
          subscriber.send(`data: ${JSON.stringify(renderState(snapshot, subscriber.user))}\n\n`);
        } catch {
          bus.subscribers.delete(subscriber);
        }
      }
    }
  } finally {
    bus.running = false;
  }
}

export function subscribe(subscriber: Subscriber): () => void {
  bus.subscribers.add(subscriber);
  startTimer();
  void tick();
  return () => {
    bus.subscribers.delete(subscriber);
    if (bus.subscribers.size === 0) stopTimer();
  };
}

/** Push fresh state immediately after a mutation instead of waiting a tick. */
export function publish() {
  void tick();
}
