/**
 * Clears all browser data: Service Workers, Cache API, IndexedDB, localStorage, sessionStorage.
 * Useful for tests and for the reset settings feature.
 */

export interface ClearBrowserDataOptions {
  /** If true, keep IndexedDB databases (user files) */
  keepIndexedDB?: boolean;
  /** If true, keep Service Workers registered */
  keepServiceWorker?: boolean;
  /** If true, keep localStorage */
  keepLocalStorage?: boolean;
  /** If true, keep sessionStorage */
  keepSessionStorage?: boolean;
}

/**
 * Clears all browser data with configurable options.
 *
 * @param options - Configuration options for what to keep
 *
 * @example
 * // Clear everything (full reset)
 * await clearBrowserData();
 *
 * @example
 * // Keep user files (IndexedDB)
 * await clearBrowserData({ keepIndexedDB: true });
 *
 * @example
 * // Keep everything except cache
 * await clearBrowserData({ keepIndexedDB: true, keepServiceWorker: true, keepLocalStorage: true });
 */
export async function clearBrowserData(options?: ClearBrowserDataOptions): Promise<void> {
  // Use globalThis for compatibility with both browser and Node.js environments
  const globalScope =
    typeof globalThis !== 'undefined'
      ? globalThis
      : typeof window !== 'undefined'
        ? window
        : undefined;

  if (!globalScope) {
    return;
  }

  // Clear Service Workers
  if (!options?.keepServiceWorker && 'serviceWorker' in globalScope.navigator) {
    const registrations = await (
      globalScope.navigator as Navigator & {
        serviceWorker: { getRegistrations: () => Promise<{ unregister: () => Promise<void> }[]> };
      }
    ).serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
    }
  }

  // Clear Cache API
  if ('caches' in globalScope) {
    const cacheNames = await (
      globalScope as unknown as {
        caches: { keys: () => Promise<string[]>; delete: (name: string) => Promise<boolean> };
      }
    ).caches.keys();
    for (const name of cacheNames) {
      await (
        globalScope as unknown as { caches: { delete: (name: string) => Promise<boolean> } }
      ).caches.delete(name);
    }
  }

  // Clear IndexedDB
  if (!options?.keepIndexedDB && 'indexedDB' in globalScope) {
    const dbs = await (
      globalScope as unknown as {
        indexedDB: {
          databases: () => Promise<Array<{ name?: string }>>;
          deleteDatabase: (name: string) => void;
        };
      }
    ).indexedDB.databases();
    for (const db of dbs) {
      if (db.name) {
        (
          globalScope as unknown as { indexedDB: { deleteDatabase: (name: string) => void } }
        ).indexedDB.deleteDatabase(db.name);
      }
    }
  }

  // Clear localStorage
  if (!options?.keepLocalStorage && 'localStorage' in globalScope) {
    (globalScope as unknown as { localStorage: { clear: () => void } }).localStorage.clear();
  }

  // Clear sessionStorage
  if (!options?.keepSessionStorage && 'sessionStorage' in globalScope) {
    (globalScope as unknown as { sessionStorage: { clear: () => void } }).sessionStorage.clear();
  }
}
