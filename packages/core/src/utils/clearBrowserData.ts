export interface ClearBrowserDataOptions {
  keepIndexedDB?: boolean;
  keepServiceWorker?: boolean;
  keepLocalStorage?: boolean;
  keepSessionStorage?: boolean;
}

export async function clearBrowserData(options?: ClearBrowserDataOptions): Promise<void> {
  const globalScope =
    typeof globalThis !== 'undefined'
      ? globalThis
      : typeof window !== 'undefined'
        ? window
        : undefined;

  if (!globalScope) {
    return;
  }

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

  if (!options?.keepLocalStorage && 'localStorage' in globalScope) {
    (globalScope as unknown as { localStorage: { clear: () => void } }).localStorage.clear();
  }

  if (!options?.keepSessionStorage && 'sessionStorage' in globalScope) {
    (globalScope as unknown as { sessionStorage: { clear: () => void } }).sessionStorage.clear();
  }
}
