import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const recovery = readFileSync('public/browser-recovery.js', 'utf8');

test('removes stale workers and offline caches before reloading a controlled page', async () => {
  const actions: string[] = [];
  const caches = {
    keys: async () => ['workbox-precache', 'old-runtime'],
    delete: async (name: string) => {
      actions.push(name);
    },
  };
  await runInNewContext(recovery, {
    navigator: {
      serviceWorker: {
        controller: {},
        getRegistrations: async () => [
          {
            unregister: async () => {
              actions.push('unregister');
            },
          },
        ],
      },
    },
    window: { caches, location: { reload: () => actions.push('reload') } },
    caches,
    console,
  });
  assert.deepEqual(actions, ['unregister', 'workbox-precache', 'old-runtime', 'reload']);
});

test('a clean browser does not clear caches or reload repeatedly', async () => {
  await runInNewContext(recovery, {
    navigator: { serviceWorker: { controller: null, getRegistrations: async () => [] } },
    window: { location: { reload: () => assert.fail('Unexpected reload') } },
    console,
  });
});

test('replacement Vite worker retires itself and returns existing windows to the network', async () => {
  const actions: string[] = [];
  const listeners: Record<string, (event: { waitUntil(promise: Promise<unknown>): void }) => void> = {};
  runInNewContext(readFileSync('public/dev-sw.js', 'utf8'), {
    self: {
      addEventListener: (type: string, callback: (typeof listeners)[string]) => {
        listeners[type] = callback;
      },
      skipWaiting: async () => {
        actions.push('skipWaiting');
      },
      clients: {
        claim: async () => {
          actions.push('claim');
        },
        matchAll: async () => [
          {
            url: 'http://localhost:3000/',
            navigate: async (url: string) => {
              actions.push(url);
            },
          },
        ],
      },
      registration: {
        unregister: async () => {
          actions.push('unregister');
        },
      },
    },
    caches: {
      keys: async () => ['workbox-cache'],
      delete: async (name: string) => {
        actions.push(name);
      },
    },
  });
  let pending: Promise<unknown> = Promise.resolve();
  const event = {
    waitUntil: (promise: Promise<unknown>) => {
      pending = promise;
    },
  };
  listeners.install(event);
  await pending;
  listeners.activate(event);
  await pending;
  assert.deepEqual(actions, ['skipWaiting', 'claim', 'unregister', 'workbox-cache', 'http://localhost:3000/']);
  assert.equal(listeners.fetch, undefined);
});
