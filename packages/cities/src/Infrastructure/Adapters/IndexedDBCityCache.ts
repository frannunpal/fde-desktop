/**
 * IndexedDBCityCache - Adapter that persists generated cities in IndexedDB.
 *
 * localStorage is too small for full map data; IndexedDB has plenty of space
 * and async access. Falls back to a no-op cache if `indexedDB` is unavailable
 * (SSR, jsdom without polyfill).
 */

import {
  deserializeBuilding,
  serializeBuilding,
  type SerializedBuilding,
} from '../../Domain/Entities/Building';
import type {
  CityCacheEntry,
  ICityCache,
  TensorFieldRecipe,
} from '../../Application/Ports/ICityCache';
import {
  mapDataFromJSON,
  mapDataToJSON,
  type SerializedMapData,
} from '../../Application/UseCases/SerializeMapData';

const DB_NAME = 'cities-cache';
const STORE_NAME = 'cities';
const DB_VERSION = 1;

interface StoredRecord {
  seed: string;
  timestamp: number;
  mapData: SerializedMapData;
  buildings: SerializedBuilding[];
  tensorFieldRecipe: TensorFieldRecipe | null;
  gltfBuffer?: ArrayBuffer;
}

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'seed' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txComplete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function reqResult<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function entryToRecord(entry: CityCacheEntry): StoredRecord {
  return {
    seed: entry.seed,
    timestamp: entry.timestamp,
    mapData: mapDataToJSON(entry.mapData),
    buildings: entry.buildings.map(serializeBuilding),
    tensorFieldRecipe: entry.tensorFieldRecipe,
    gltfBuffer: entry.gltfBuffer,
  };
}

function recordToEntry(record: StoredRecord): CityCacheEntry {
  return {
    seed: record.seed,
    timestamp: record.timestamp,
    mapData: mapDataFromJSON(record.mapData),
    buildings: record.buildings.map(deserializeBuilding),
    tensorFieldRecipe: record.tensorFieldRecipe,
    gltfBuffer: record.gltfBuffer,
  };
}

export class IndexedDBCityCache implements ICityCache {
  async get(seed: string): Promise<CityCacheEntry | null> {
    if (!hasIndexedDB()) return null;
    const db = await openDB();
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const record = await reqResult<StoredRecord | undefined>(store.get(seed));
      await txComplete(tx);
      return record ? recordToEntry(record) : null;
    } finally {
      db.close();
    }
  }

  async put(entry: CityCacheEntry): Promise<void> {
    if (!hasIndexedDB()) return;
    const db = await openDB();
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(entryToRecord(entry));
      await txComplete(tx);
    } finally {
      db.close();
    }
  }

  async delete(seed: string): Promise<void> {
    if (!hasIndexedDB()) return;
    const db = await openDB();
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(seed);
      await txComplete(tx);
    } finally {
      db.close();
    }
  }

  async prune(maxEntries: number): Promise<void> {
    if (!hasIndexedDB()) return;
    if (maxEntries < 0) return;
    const db = await openDB();
    try {
      const readTx = db.transaction(STORE_NAME, 'readonly');
      const all = await reqResult<StoredRecord[]>(readTx.objectStore(STORE_NAME).getAll());
      await txComplete(readTx);
      if (all.length <= maxEntries) return;

      const sorted = [...all].sort((a, b) => b.timestamp - a.timestamp);
      const toDelete = sorted.slice(maxEntries);

      const writeTx = db.transaction(STORE_NAME, 'readwrite');
      const store = writeTx.objectStore(STORE_NAME);
      for (const record of toDelete) {
        store.delete(record.seed);
      }
      await txComplete(writeTx);
    } finally {
      db.close();
    }
  }

  async clear(): Promise<void> {
    if (!hasIndexedDB()) return;
    const db = await openDB();
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      await txComplete(tx);
    } finally {
      db.close();
    }
  }
}
