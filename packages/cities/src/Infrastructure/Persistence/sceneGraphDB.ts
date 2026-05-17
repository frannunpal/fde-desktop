/**
 * sceneGraphDB — IndexedDB persistence for scene graph data
 *
 * Uses raw IndexedDB (no dependencies). Each key stores a complete
 * scene graph snapshot (SceneNode[]) for a given window/app.
 *
 * Schema:
 *   DB: 'fde-cities-scene-graph' (v1)
 *   Store: 'scene-graphs' — key-value (key = windowId or appId)
 *
 * Usage:
 *   await saveSceneGraph('cities-main', sceneNodes);
 *   const nodes = await loadSceneGraph<SceneNode[]>('cities-main');
 *   await deleteSceneGraph('cities-main');
 */

const DB_NAME = 'fde-cities-scene-graph';
const DB_VERSION = 1;
const STORE_NAME = 'scene-graphs';

// ─── Internal: get DB connection ──────────────────────────────────────────

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject(new Error(`IndexedDB open error: ${(event.target as IDBOpenDBRequest).error?.message}`));
    };
  });
}

// ─── Public API ───────────────────────────────────────────────────────────

/**
 * Save a scene graph to IndexedDB.
 * Fire-and-forget safe — errors are silently caught.
 * Returns true if saved successfully, false if failed.
 */
export async function saveSceneGraph<T = unknown>(
  key: string,
  data: T,
): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise<boolean>((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(data, key);

      request.onsuccess = () => {
        resolve(true);
      };

      request.onerror = (event) => {
        console.error('[sceneGraphDB] save error:', (event.target as IDBRequest).error);
        resolve(false);
      };

      transaction.oncomplete = () => {
        db.close();
      };
    });
  } catch (err) {
    console.error('[sceneGraphDB] save exception:', err);
    return false;
  }
}

/**
 * Load a scene graph from IndexedDB.
 * Returns the data or null if not found / error.
 */
export async function loadSceneGraph<T = unknown>(
  key: string,
): Promise<T | null> {
  try {
    const db = await openDB();
    return new Promise<T | null>((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);

      request.onsuccess = (event) => {
        resolve((event.target as IDBRequest).result ?? null);
      };

      request.onerror = (event) => {
        console.error('[sceneGraphDB] load error:', (event.target as IDBRequest).error);
        resolve(null);
      };

      transaction.oncomplete = () => {
        db.close();
      };
    });
  } catch (err) {
    console.error('[sceneGraphDB] load exception:', err);
    return null;
  }
}

/**
 * Delete a scene graph from IndexedDB.
 */
export async function deleteSceneGraph(key: string): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise<boolean>((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(key);

      request.onsuccess = () => resolve(true);
      request.onerror = () => resolve(false);

      transaction.oncomplete = () => db.close();
    });
  } catch (err) {
    console.error('[sceneGraphDB] delete exception:', err);
    return false;
  }
}

/**
 * List all keys stored in the scene graph database.
 */
export async function listSceneGraphKeys(): Promise<string[]> {
  try {
    const db = await openDB();
    return new Promise<string[]>((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAllKeys();

      request.onsuccess = (event) => {
        resolve((event.target as IDBRequest).result as string[]);
      };

      request.onerror = () => resolve([]);

      transaction.oncomplete = () => db.close();
    });
  } catch (err) {
    console.error('[sceneGraphDB] listKeys exception:', err);
    return [];
  }
}
