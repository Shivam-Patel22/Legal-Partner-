'use client';

import { useEffect, useRef } from 'react';
import { getApiBaseUrl } from './api';

export interface RealtimeEvent {
  id: string;
  event: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

const KNOWN_EVENTS = [
  'notification:new',
  'booking:created',
  'booking:updated',
  'quotation:created',
  'quotation:updated',
  'document:uploaded',
  'invoice:created',
  'invoice:updated',
  'payment:updated',
  'message:new',
  'provider:updated',
  'category:updated',
  'service:updated',
  'notification:read',
  'user:updated',
];

export function useRealtime(
  onEvent: (event: RealtimeEvent) => void,
  enabled = true
) {
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return;
    }

    const seenIds = new Set<string>();
    const url = `${getApiBaseUrl()}/realtime/stream`;
    let source: EventSource | null = null;

    try {
      source = new EventSource(url, { withCredentials: true });
    } catch {
      return;
    }

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let pendingEvent: RealtimeEvent | null = null;
    let lastVisibilitySyncAt = 0;

    const flushEvent = () => {
      debounceTimer = null;
      if (!pendingEvent) return;
      const evt = pendingEvent;
      pendingEvent = null;
      handlerRef.current(evt);
    };

    const scheduleSync = (evt: RealtimeEvent) => {
      pendingEvent = evt;
      if (debounceTimer) return;
      debounceTimer = setTimeout(flushEvent, 750);
    };

    const listener = (raw: MessageEvent) => {
      try {
        const parsed = JSON.parse(raw.data) as RealtimeEvent;
        if (parsed.id && seenIds.has(parsed.id)) return;
        if (parsed.id) {
          seenIds.add(parsed.id);
          if (seenIds.size > 200) {
            const first = seenIds.values().next().value;
            if (first) seenIds.delete(first);
          }
        }
        scheduleSync(parsed);
      } catch {
        // Ignore malformed payloads
      }
    };

    for (const evt of KNOWN_EVENTS) {
      source.addEventListener(evt, listener);
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastVisibilitySyncAt < 15_000) return;
        lastVisibilitySyncAt = now;
        scheduleSync({
          id: '',
          event: 'reconnect:sync',
          payload: {},
          timestamp: new Date().toISOString(),
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (debounceTimer) clearTimeout(debounceTimer);
      if (source) {
        for (const evt of KNOWN_EVENTS) {
          source.removeEventListener(evt, listener);
        }
        source.close();
      }
    };
  }, [enabled]);
}
