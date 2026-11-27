'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { StatePayload } from '@/lib/types';

export async function postJson(path: string, data: unknown) {
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json().catch(() => ({ error: 'The server returned an unexpected response.' }));
  if (!response.ok) throw new Error(result.error ?? 'The request failed.');
  return result as { ok: boolean };
}

/**
 * Keeps the room in sync over server-sent events and falls back to polling if
 * the stream cannot be established (proxies, flaky networks, older browsers).
 */
export function useLiveState(archive: string) {
  const [state, setState] = useState<StatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const offset = useRef(0);
  const archiveRef = useRef(archive);
  archiveRef.current = archive;

  const apply = useCallback((payload: StatePayload) => {
    offset.current = new Date(payload.serverTime).getTime() - Date.now();
    setState(payload);
    setLoading(false);
    setError('');
  }, []);

  const refresh = useCallback(async () => {
    try {
      const query = archiveRef.current ? `?quiz=${encodeURIComponent(archiveRef.current)}` : '';
      const response = await fetch(`/api/state${query}`, { cache: 'no-store' });
      if (response.status === 401) {
        setState(null);
        return;
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? 'Could not load the quiz.');
      apply(payload);
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    let disposed = false;
    let source: EventSource | null = null;
    let pollTimer: number | undefined;
    let reconnect: number | undefined;
    const url = `/api/events${archive ? `?quiz=${encodeURIComponent(archive)}` : ''}`;

    const stopPolling = () => {
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = undefined;
    };

    const startPolling = () => {
      if (pollTimer) return;
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') void refresh();
      }, 3000);
    };

    const connect = () => {
      if (disposed) return;
      source = new EventSource(url);
      source.onopen = stopPolling;
      source.onmessage = (event) => {
        try {
          apply(JSON.parse(event.data) as StatePayload);
        } catch {
          // Ignore a malformed frame; the next one arrives shortly.
        }
      };
      source.onerror = () => {
        source?.close();
        source = null;
        if (disposed) return;
        startPolling();
        reconnect = window.setTimeout(connect, 15000);
      };
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };

    document.addEventListener('visibilitychange', onVisible);
    connect();

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisible);
      source?.close();
      stopPolling();
      if (reconnect) window.clearTimeout(reconnect);
    };
  }, [archive, apply, refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const act = useCallback(
    async (path: string, data: unknown = {}, success = '') => {
      setBusy(true);
      setError('');
      try {
        await postJson(path, data);
        if (success) setNotice(success);
        await refresh();
        return true;
      } catch (caught) {
        setError((caught as Error).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  return { state, loading, error, setError, notice, busy, act, refresh, offset };
}
