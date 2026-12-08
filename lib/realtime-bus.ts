import type { ActivityEventRecord } from '@/lib/types';

type Listener = (event: ActivityEventRecord) => void;

declare global {
  var _climaRealtimeListeners: Set<Listener> | undefined;
}

const listeners: Set<Listener> =
  globalThis._climaRealtimeListeners || new Set<Listener>();
globalThis._climaRealtimeListeners = listeners;

export function subscribeActivityStream(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishActivityEvent(event: ActivityEventRecord): void {
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Ignore closed stream listener
    }
  }
}
