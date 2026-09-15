/**
 * simulationLogStore — Shared simulation event log (EN PACKAGES/CITIES)
 *
 * Contrato compartido para TODAS las apps de fde-desktop: cualquier app
 * puede emitir SimulationEvents (ciudadanos, economía, futuro) y cualquier
 * app puede consumirlos (city-log, dashboards, ink, etc.).
 *
 * - Buffer circular: guarda los últimos MAX_EVENTS eventos.
 * - Persistencia user-scoped (localStorage por usuario), DEBOUNCED: el log
 *   se escribe a disco como máximo una vez cada LOG_PERSIST_DEBOUNCE_MS —
 *   un tick de simulación (o un seek en la timeline) puede emitir miles de
 *   eventos; serializar el buffer completo en cada `set()` bloquea el main
 *   thread (medido: 2.5MB por write). El estado en memoria se actualiza
 *   SIEMPRE al instante; solo la copia durable se difiere.
 * - subscribe(cb) para consumo reactivo fuera de React.
 *
 * @see Domain/Events/SimulationEvent.ts — contrato de eventos
 */

import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';
import { createUserScopedStorage } from '@fde-desktop/fde-core';
import type { SimulationEvent, SimulationEventType } from '../../Domain/Events/SimulationEvent';
import { IndexedDBCityCache } from '../Adapters/IndexedDBCityCache';
import { useCitiesStore } from './citiesStore';

/**
 * Maximum number of events kept (circular buffer) */
export const MAX_LOG_EVENTS = 10_000;

/** Debounce window for persistence writes (ms). */
export const LOG_PERSIST_DEBOUNCE_MS = 2_000;

// ── Activity persistence (IndexedDB v2) ─────────────────────────────────────
// Simulation events are ALSO persisted to the IndexedDB `activity` store
// (keyed [seed, simTime]) so the city-log can page a ±1h window around any
// requested time without holding the whole 10k buffer in memory. Writes are
// accumulated and flushed on the same debounce as the localStorage copy.
let activityCache: IndexedDBCityCache | null = null;
let activityTimer: ReturnType<typeof setTimeout> | null = null;
const activityPending = new Map<string, SimulationEvent[]>();

function getActivityCache(): IndexedDBCityCache {
  if (!activityCache) activityCache = new IndexedDBCityCache();
  return activityCache;
}

function queueActivity(events: SimulationEvent[]): void {
  if (events.length === 0) return;
  const seed = useCitiesStore.getState().seed;
  if (!seed) return; // no city loaded yet
  const existing = activityPending.get(seed) ?? [];
  activityPending.set(seed, [...existing, ...events]);
  if (activityTimer) clearTimeout(activityTimer);
  activityTimer = setTimeout(flushActivity, LOG_PERSIST_DEBOUNCE_MS);
}

function flushActivity(): void {
  if (activityTimer) {
    clearTimeout(activityTimer);
    activityTimer = null;
  }
  for (const [seed, events] of activityPending) {
    void getActivityCache()
      .putActivity(seed, events)
      .catch(() => {
        // IndexedDB unavailable/full — the localStorage debounced copy still
        // holds the recent buffer; activity persistence is best-effort.
      });
  }
  activityPending.clear();
}

export interface SimulationLogState {
  events: SimulationEvent[];
}

export interface SimulationLogActions {
  /** Append an event (trims to MAX_LOG_EVENTS) */
  emitEvent: (event: SimulationEvent) => void;
  /**
   * Append many events in a single store update (single persistence write).
   * Engines emit per-citizen events (spawn, activity transitions) — persisting
   * one-by-one is O(n²) on the events array and froze the main thread with
   * 4000+ citizens (3.8s measured). Batched writes keep the UI responsive.
   */
  emitBatch: (events: SimulationEvent[]) => void;
  /** Replace the whole buffer (e.g. restore from storage) */
  setEvents: (events: SimulationEvent[]) => void;
  /** Clear the log */
  clear: () => void;
  /** Subscribe to new events (returns unsubscribe) */
  subscribe: (cb: (event: SimulationEvent) => void) => () => void;
  /** Events of a given type (reactive helper via selector) */
  eventsOfType: (type: SimulationEventType) => SimulationEvent[];
  /** Force a synchronous write of the current buffer (used by tests + clear) */
  flushPersist: () => void;
  /**
   * Page a ±radiusHours window of events from the IndexedDB activity store
   * (v2). Used by the city-log when the timeline seeks — loads only the
   * requested window instead of the whole 10k buffer.
   */
  queryActivity: (seed: string, hour: number, radiusHours?: number) => Promise<SimulationEvent[]>;
}

// Module-level subscriber list (not persisted)
const subscribers = new Set<(event: SimulationEvent) => void>();

// ── Debounced persistence storage ───────────────────────────────────────────
// Zustand's persist middleware calls storage.setItem() synchronously on every
// set(). With a full 10k-event buffer that serializes ~2.5MB per write —
// visible main-thread jank when a timeline seek bursts thousands of events.
// Wrapping the real storage in a debouncer coalesces writes into ONE setItem
// LOG_PERSIST_DEBOUNCE_MS after the last change, while getItem (rehydration)
// stays synchronous. flushPersist() forces an immediate write.

type DebouncedStorage = {
  flush: () => void;
};

type LogStorageState = { events: SimulationEvent[] };

function createDebouncedStorage<State extends LogStorageState>(
  inner: PersistStorage<State> | undefined,
): PersistStorage<State> & DebouncedStorage {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: StorageValue<State> | null = null;
  let pendingName = '';

  const schedule = () => {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      if (pending !== null) {
        const name = pendingName;
        const value = pending;
        pending = null;
        pendingName = '';
        inner?.setItem(name, value);
      }
    }, LOG_PERSIST_DEBOUNCE_MS);
  };

  return {
    getItem: name => inner?.getItem(name) ?? null,
    setItem: (name, value) => {
      pending = value;
      pendingName = name;
      schedule();
    },
    removeItem: name => inner?.removeItem(name),
    flush: () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (pending !== null) {
        const name = pendingName;
        const value = pending;
        pending = null;
        pendingName = '';
        inner?.setItem(name, value);
      }
    },
  };
}

// The debounced wrapper around createUserScopedStorage's result. `persist`
// middleware receives this; `flushPersist` reaches it via the module binding.
let debouncedRef: (PersistStorage<LogStorageState> & DebouncedStorage) | undefined;

function getDebouncedStorage() {
  if (!debouncedRef) {
    debouncedRef = createDebouncedStorage(
      createUserScopedStorage() as unknown as PersistStorage<LogStorageState>,
    );
  }
  return debouncedRef;
}

export const useSimulationLogStore = create<SimulationLogState & SimulationLogActions>()(
  persist(
    (set, get) => ({
      events: [],

      emitEvent: event => {
        set(state => {
          const events = [...state.events, event];
          // Circular buffer: keep the newest MAX_LOG_EVENTS
          const trimmed =
            events.length > MAX_LOG_EVENTS ? events.slice(events.length - MAX_LOG_EVENTS) : events;
          return { events: trimmed };
        });
        // Notify external subscribers (outside React tree)
        for (const cb of subscribers) {
          try {
            cb(event);
          } catch {
            // subscriber errors must not break the log
          }
        }
      },

      emitBatch: events => {
        if (events.length === 0) return;
        set(state => {
          const merged = [...state.events, ...events];
          // Circular buffer: keep the newest MAX_LOG_EVENTS
          const trimmed =
            merged.length > MAX_LOG_EVENTS ? merged.slice(merged.length - MAX_LOG_EVENTS) : merged;
          return { events: trimmed };
        });
        // Persist the batch to IndexedDB activity store (debounced).
        queueActivity(events);
        // Notify external subscribers (outside React tree)
        for (const cb of subscribers) {
          for (const event of events) {
            try {
              cb(event);
            } catch {
              // subscriber errors must not break the log
            }
          }
        }
      },

      setEvents: events => {
        const trimmed =
          events.length > MAX_LOG_EVENTS ? events.slice(events.length - MAX_LOG_EVENTS) : events;
        set({ events: trimmed });
        // Restores replace the whole buffer → flush so the persisted copy
        // matches (hydration + test setup must land before asserts).
        useSimulationLogStore.getState().flushPersist();
      },

      clear: () => {
        set({ events: [] });
        // A cleared log should also clear the persisted copy promptly.
        useSimulationLogStore.getState().flushPersist();
      },

      subscribe: cb => {
        subscribers.add(cb);
        return () => {
          subscribers.delete(cb);
        };
      },

      eventsOfType: type => get().events.filter(e => e.type === type),

      flushPersist: () => {
        getDebouncedStorage().flush();
        flushActivity();
      },

      queryActivity: (seed: string, hour: number, radiusHours = 1) => {
        // Also flush anything pending so a fresh seek sees recent events.
        flushActivity();
        return getActivityCache().queryRange(seed, hour, radiusHours);
      },
    }),
    {
      name: 'fde-desktop:cities:simulationLog',
      // createUserScopedStorage already wraps createJSONStorage internally
      storage: getDebouncedStorage(),
      version: 0,
      partialize: state => ({ events: state.events }),
    },
  ),
);

export type { SimulationEvent, SimulationEventType };
