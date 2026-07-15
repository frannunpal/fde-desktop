/**
 * migrateToMultiUser.ts
 *
 * Migrates existing single-user data to the multi-user namespace.
 * When a user upgrades from single-user to multi-user mode, this script:
 *
 * 1. Detects existing data in legacy keys ('fde-desktop:*')
 * 2. Copies it to the 'default' user namespace ('fde-desktop:default:*')
 * 3. Migrates IndexedDB from 'fde-desktop-fs' to 'fde-desktop-fs-default'
 * 4. Marks migration as complete so it only runs once
 */

const MIGRATION_VERSION_KEY = 'fde-desktop:migration-multiuser-version';
const MIGRATION_VERSION = 1;

const STORE_KEYS = [
  'fde-desktop',
  'fde-desktop:settings',
  'fde-desktop:appTempMemory',
  'fde-desktop:onboarding-completed',
];

function getDefaultKey(baseKey: string): string {
  if (baseKey === 'fde-desktop') return 'fde-desktop:default';
  return baseKey.replace('fde-desktop:', 'fde-desktop:default:');
}

function migrateLocalStorage(): number {
  let migrated = 0;
  for (const key of STORE_KEYS) {
    const value = localStorage.getItem(key);
    if (value === null) continue;
    const defaultKey = getDefaultKey(key);
    if (localStorage.getItem(defaultKey) !== null) continue;
    localStorage.setItem(defaultKey, value);
    migrated++;
  }
  return migrated;
}

export async function migrateIndexedDB(indexedDBOverride?: IDBFactory): Promise<number> {
  const idb = indexedDBOverride ?? (typeof indexedDB !== 'undefined' ? indexedDB : undefined);
  if (!idb || typeof idb.open !== 'function') {
    return 0;
  }

  const SOURCE_DB = 'fde-desktop-fs';
  const TARGET_DB = 'fde-desktop-fs-default';
  const DB_VERSION = 2;

  const timeout = new Promise<number>(resolve => setTimeout(() => resolve(0), 2000));

  const migration = new Promise<number>(resolve => {
    try {
      const openRequest = idb.open(SOURCE_DB, DB_VERSION);

      openRequest.onsuccess = () => {
        const sourceDb = openRequest.result;
        const tx = sourceDb.transaction(['nodes', 'blobs', 'metadata'], 'readonly');
        const countRequest = tx.objectStore('nodes').count();

        countRequest.onsuccess = () => {
          if (countRequest.result === 0) {
            sourceDb.close();
            resolve(0);
            return;
          }

          const targetOpenRequest = indexedDB.open(TARGET_DB, DB_VERSION);

          targetOpenRequest.onupgradeneeded = () => {
            const db = targetOpenRequest.result;
            if (!db.objectStoreNames.contains('nodes')) db.createObjectStore('nodes');
            if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
            if (!db.objectStoreNames.contains('metadata')) db.createObjectStore('metadata');
          };

          targetOpenRequest.onsuccess = () => {
            const targetDb = targetOpenRequest.result;

            // Copy nodes
            const readTx = sourceDb.transaction('nodes', 'readonly');
            const readStore = readTx.objectStore('nodes');
            const getAll = readStore.getAll();
            const getAllKeys = readStore.getAllKeys();

            getAll.onsuccess = () => {
              const values = getAll.result;
              const keys = getAllKeys.result;

              const writeTx = targetDb.transaction('nodes', 'readwrite');
              const writeStore = writeTx.objectStore('nodes');
              for (let i = 0; i < values.length; i++) {
                writeStore.put(values[i], keys[i]);
              }

              writeTx.oncomplete = () => {
                // Copy blobs
                const blobReadTx = sourceDb.transaction('blobs', 'readonly');
                const blobReadStore = blobReadTx.objectStore('blobs');
                const blobGetAll = blobReadStore.getAll();
                const blobGetAllKeys = blobReadStore.getAllKeys();

                blobGetAll.onsuccess = () => {
                  const blobValues = blobGetAll.result;
                  const blobKeys = blobGetAllKeys.result;

                  const blobWriteTx = targetDb.transaction('blobs', 'readwrite');
                  const blobWriteStore = blobWriteTx.objectStore('blobs');
                  for (let i = 0; i < blobValues.length; i++) {
                    blobWriteStore.put(blobValues[i], blobKeys[i]);
                  }

                  blobWriteTx.oncomplete = () => {
                    // Copy metadata
                    const metaReadTx = sourceDb.transaction('metadata', 'readonly');
                    const metaReadStore = metaReadTx.objectStore('metadata');
                    const metaGetAll = metaReadStore.getAll();
                    const metaGetAllKeys = metaReadStore.getAllKeys();

                    metaGetAll.onsuccess = () => {
                      const metaValues = metaGetAll.result;
                      const metaKeys = metaGetAllKeys.result;

                      const metaWriteTx = targetDb.transaction('metadata', 'readwrite');
                      const metaWriteStore = metaWriteTx.objectStore('metadata');
                      for (let i = 0; i < metaValues.length; i++) {
                        metaWriteStore.put(metaValues[i], metaKeys[i]);
                      }

                      metaWriteTx.oncomplete = () => {
                        sourceDb.close();
                        targetDb.close();
                        resolve(values.length);
                      };
                    };
                  };
                };
              };
            };
          };

          targetOpenRequest.onerror = () => {
            sourceDb.close();
            resolve(0);
          };
        };

        countRequest.onerror = () => {
          sourceDb.close();
          resolve(0);
        };
      };

      openRequest.onerror = () => resolve(0);
    } catch {
      resolve(0);
    }
  });

  return Promise.race([timeout, migration]);
}

export async function migrateToMultiUser(indexedDBOverride?: IDBFactory): Promise<{
  localStorageMigrated: number;
  indexedDbMigrated: number;
  alreadyRan: boolean;
}> {
  const version = localStorage.getItem(MIGRATION_VERSION_KEY);
  if (version !== null) {
    return { localStorageMigrated: 0, indexedDbMigrated: 0, alreadyRan: true };
  }

  const localStorageMigrated = migrateLocalStorage();
  const indexedDbMigrated = await migrateIndexedDB(indexedDBOverride);

  localStorage.setItem(MIGRATION_VERSION_KEY, String(MIGRATION_VERSION));

  return { localStorageMigrated, indexedDbMigrated, alreadyRan: false };
}

export function resetMigrationState(): void {
  localStorage.removeItem(MIGRATION_VERSION_KEY);
}
