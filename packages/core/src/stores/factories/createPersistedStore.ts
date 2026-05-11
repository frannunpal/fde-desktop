import { create } from 'zustand';
import type { StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PersistOptions } from 'zustand/middleware';

/**
 * Creates a paused-aware storage wrapper for Zustand persist.
 * This allows pausing/resuming writes to storage, useful for:
 * - Preventing unnecessary writes during rapid updates
 * - Controlling when persistence happens (e.g., during settings changes)
 * - Avoiding storage contention during batched updates
 *
 * @example
 * // Create a paused-aware storage
 * const storage = createPausedAwareStorage('my-store-paused');
 *
 * // In your store:
 * persist(store, { name: 'my-store', storage });
 *
 * // Control persistence:
 * pausePersist('my-store-paused');
 * // ... rapid updates ...
 * resumePersist('my-store-paused', useMyStore);
 */
export function createPausedAwareStorage(storageKey: string, baseStorage: Storage = localStorage) {
  let paused = false;

  // Store for global access
  pausedStores.set(storageKey, {
    pause: () => {
      paused = true;
    },
    resume: (triggerUpdate?: () => void) => {
      paused = false;
      triggerUpdate?.();
    },
    isPaused: () => paused,
  });

  return createJSONStorage(() => ({
    getItem: (name: string) => baseStorage.getItem(name),
    setItem: (name: string, value: string) => {
      if (paused) return;
      baseStorage.setItem(name, value);
    },
    removeItem: (name: string) => {
      baseStorage.removeItem(name);
    },
  }));
}

/**
 * Global registry for paused-aware stores.
 */
const pausedStores = new Map<
  string,
  {
    pause: () => void;
    resume: (triggerUpdate?: () => void) => void;
    isPaused: () => boolean;
  }
>();

/**
 * Pause persistence for a store by its storage key.
 * While paused, setItem calls are no-ops.
 *
 * @param storageKey - The storage key used in persist options
 */
export function pausePersist(storageKey: string): void {
  pausedStores.get(storageKey)?.pause();
}

/**
 * Resume persistence for a store by its storage key.
 * Optionally triggers a state update to sync pending changes.
 *
 * @param storageKey - The storage key used in persist options
 * @param triggerUpdate - Optional function to call to trigger a state update
 */
export function resumePersist(storageKey: string, triggerUpdate?: () => void): void {
  pausedStores.get(storageKey)?.resume(triggerUpdate);
}

/**
 * Check if persistence is paused for a store.
 */
export function isPersistPaused(storageKey: string): boolean {
  return pausedStores.get(storageKey)?.isPaused() ?? false;
}

/**
 * Options for creating a persisted Zustand store.
 *
 * @template T - The state shape
 * @template Persisted - The partial state that gets persisted (defaults to T)
 */
export interface CreatePersistedStoreOptions<T extends object, Persisted = T> {
  /** Unique storage key for localStorage */
  name: string;
  /** Storage backend (defaults to localStorage) */
  storage?: Storage;
  /** Enable paused-aware storage for controlled persistence */
  pausedAware?: boolean;
  /** Pick which state keys to persist (defaults to all) */
  partialize?: (state: T) => Persisted;
  /** Custom merge function for rehydrating state */
  merge?: (persisted: unknown, current: T) => T;
  /** Version number for the persisted state schema (for migrate) */
  version?: number;
  /** Migration function to transform persisted state from older versions */
  migrate?: (persisted: unknown, version: number) => Persisted;
}

/**
 * Creates a persisted Zustand store factory.
 *
 * Lightweight helper for stores using the pattern:
 * ```ts
 * persist(store, { name: 'key', storage: createJSONStorage(() => localStorage) })
 * ```
 *
 * WHEN TO USE THIS FACTORY:
 * - Simple stores that just need localStorage persistence
 * - Stores that need paused-aware storage (like settings)
 * - Standard use cases without complex partialize/merge logic
 *
 * WHEN TO USE RAW persist():
 * - Stores with complex partialize logic (like desktopStore)
 * - Stores with custom merge functions (like desktopStore)
 * - Stores needing session storage or other custom backends
 * - Stores requiring special storage transformers
 *
 * @example
 * // Simple persisted store
 * interface MyState {
 *   value: string;
 *   setValue: (v: string) => void;
 * }
 *
 * const useMyStore = createPersistedStore<MyState>({
 *   name: 'my-store',
 *   createState: (set) => ({
 *     value: '',
 *     setValue: (v) => set({ value: v }),
 *   }),
 * });
 *
 * @example
 * // With paused-aware storage
 * const useSettingsStore = createPersistedStore<SettingsState>({
 *   name: 'settings',
 *   pausedAware: true,
 *   createState: (set) => ({ ... }),
 * });
 *
 * // Control persistence:
 * pausePersist('settings');
 * // ... rapid changes ...
 * resumePersist('settings', () => useSettingsStore.setState({}));
 */
export function createPersistedStore<T extends object, Persisted = T>(
  options: CreatePersistedStoreOptions<T, Persisted> & {
    createState: StateCreator<T, [], []>;
  },
) {
  const {
    name,
    storage = localStorage,
    pausedAware = false,
    partialize,
    merge,
    version,
    migrate,
    createState,
  } = options;

  const storageWrapper = pausedAware
    ? createPausedAwareStorage(name, storage)
    : createJSONStorage(() => storage);

  const persistOptions: PersistOptions<T, Persisted> = {
    name,
    storage: storageWrapper as unknown as PersistOptions<T, Persisted>['storage'],
    ...(partialize && { partialize }),
    ...(merge && { merge }),
    ...(version !== undefined && { version }),
    ...(migrate && { migrate }),
  };

  return create<T>()(persist(createState, persistOptions));
}

/**
 * Creates a simple localStorage storage wrapper with JSON serialization.
 * Useful for stores that don't need paused-aware storage but want a simpler import.
 *
 * @param storage - Storage backend (defaults to localStorage)
 */
export function createLocalStorage(storage: Storage = localStorage) {
  return createJSONStorage(() => storage);
}

/**
 * Type guard to check if a value is serializable for storage.
 */
export function isSerializable(value: unknown): boolean {
  try {
    JSON.stringify(value);
    return true;
  } catch {
    return false;
  }
}
