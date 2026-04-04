/**
 * Storage Migration Utility
 *
 * Migrates legacy storage keys from 'fran-desktop' prefix to 'fde-desktop' prefix.
 * This migration is idempotent and safe to run multiple times.
 *
 * Migration includes:
 * - IndexedDB databases: fran-desktop-fs → fde-desktop-fs, fran-desktop-blobs → fde-desktop-blobs
 * - localStorage keys: fran-desktop:* → fde-desktop:*
 * - Zustand persist key: fran-desktop → fde-desktop
 */

const LEGACY_PREFIX = 'fran-desktop';
const NEW_PREFIX = 'fde-desktop';

const MIGRATION_VERSION = 1;
const MIGRATION_KEY = 'fde-desktop:migration-version';

interface MigrationResult {
  indexedDB: {
    fs: boolean;
    blobs: boolean;
  };
  localStorage: {
    keysMigrated: number;
  };
  version: number;
}

let migrationComplete = false;
let migrationPromise: Promise<MigrationResult> | null = null;

/**
 * Opens an IndexedDB database and copies all data from object stores
 */
async function copyIndexedDBData(sourceName: string, targetName: string): Promise<boolean> {
  return new Promise(resolve => {
    const openSource = indexedDB.open(sourceName);

    openSource.onerror = () => {
      // Source DB doesn't exist, nothing to migrate
      resolve(false);
    };

    openSource.onsuccess = async () => {
      const sourceDB = openSource.result;
      const storeNames = Array.from(sourceDB.objectStoreNames);

      if (storeNames.length === 0) {
        sourceDB.close();
        resolve(false);
        return;
      }

      // Open target database with same version
      const openTarget = indexedDB.open(targetName, sourceDB.version);

      openTarget.onerror = () => {
        sourceDB.close();
        resolve(false);
      };

      openTarget.onupgradeneeded = event => {
        const targetDB = (event.target as IDBOpenDBRequest).result;
        // Create same object stores in target
        for (const storeName of storeNames) {
          if (!targetDB.objectStoreNames.contains(storeName)) {
            targetDB.createObjectStore(storeName);
          }
        }
      };

      openTarget.onsuccess = async () => {
        const targetDB = openTarget.result;

        try {
          // Copy data from each object store
          for (const storeName of storeNames) {
            const transaction = sourceDB.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const getAllRequest = store.getAll();

            await new Promise<void>((res, rej) => {
              getAllRequest.onsuccess = () => {
                const data = getAllRequest.result;
                if (data && data.length > 0) {
                  const targetTransaction = targetDB.transaction(storeName, 'readwrite');
                  const targetStore = targetTransaction.objectStore(storeName);

                  for (const item of data) {
                    targetStore.put(item);
                  }

                  targetTransaction.oncomplete = () => res();
                  targetTransaction.onerror = () => rej(targetTransaction.error);
                } else {
                  res();
                }
              };
              getAllRequest.onerror = () => rej(getAllRequest.error);
            });
          }

          sourceDB.close();
          targetDB.close();

          // Delete source database after successful migration
          await new Promise<void>(res => {
            const deleteRequest = indexedDB.deleteDatabase(sourceName);
            deleteRequest.onsuccess = () => res();
            deleteRequest.onerror = () => res(); // Don't fail on delete error
          });

          resolve(true);
        } catch {
          sourceDB.close();
          targetDB.close();
          resolve(false);
        }
      };
    };
  });
}

/**
 * Migrates localStorage keys from legacy prefix to new prefix
 */
function migrateLocalStorageKeys(): { keysMigrated: number } {
  const keysToMigrate: string[] = [];

  // Find all keys with legacy prefix
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key === LEGACY_PREFIX || key.startsWith(`${LEGACY_PREFIX}:`))) {
      keysToMigrate.push(key);
    }
  }

  // Migrate each key
  for (const oldKey of keysToMigrate) {
    const newKey = oldKey.replace(LEGACY_PREFIX, NEW_PREFIX);
    const value = localStorage.getItem(oldKey);

    if (value !== null) {
      // Only migrate if new key doesn't exist (idempotent)
      if (localStorage.getItem(newKey) === null) {
        localStorage.setItem(newKey, value);
      }
      // Remove old key
      localStorage.removeItem(oldKey);
    }
  }

  return { keysMigrated: keysToMigrate.length };
}

/**
 * Runs the complete storage migration
 *
 * @returns MigrationResult with details about what was migrated
 */
export async function migrateStorage(): Promise<MigrationResult> {
  // Return cached result if migration already completed
  if (migrationComplete) {
    return {
      indexedDB: { fs: false, blobs: false },
      localStorage: { keysMigrated: 0 },
      version: MIGRATION_VERSION,
    };
  }

  // Return existing promise if migration is in progress
  if (migrationPromise) {
    return migrationPromise;
  }

  migrationPromise = (async () => {
    console.log('[Migration] Starting storage migration...');

    // Check if migration already ran
    const existingVersion = localStorage.getItem(MIGRATION_KEY);
    if (existingVersion === String(MIGRATION_VERSION)) {
      console.log('[Migration] Already migrated, skipping.');
      migrationComplete = true;
      return {
        indexedDB: { fs: false, blobs: false },
        localStorage: { keysMigrated: 0 },
        version: MIGRATION_VERSION,
      };
    }

    // Migrate IndexedDB databases
    let migratedFs = false;
    let migratedBlobs = false;

    try {
      migratedFs = await copyIndexedDBData('fran-desktop-fs', 'fde-desktop-fs');
      if (migratedFs) {
        console.log('[Migration] Migrated IndexedDB: fran-desktop-fs → fde-desktop-fs');
      }
    } catch (error) {
      console.warn('[Migration] Failed to migrate fran-desktop-fs:', error);
    }

    try {
      migratedBlobs = await copyIndexedDBData('fran-desktop-blobs', 'fde-desktop-blobs');
      if (migratedBlobs) {
        console.log('[Migration] Migrated IndexedDB: fran-desktop-blobs → fde-desktop-blobs');
      }
    } catch (error) {
      console.warn('[Migration] Failed to migrate fran-desktop-blobs:', error);
    }

    // Migrate localStorage keys
    const { keysMigrated } = migrateLocalStorageKeys();
    if (keysMigrated > 0) {
      console.log(`[Migration] Migrated ${keysMigrated} localStorage keys`);
    }

    // Mark migration as complete
    localStorage.setItem(MIGRATION_KEY, String(MIGRATION_VERSION));

    console.log('[Migration] Storage migration complete.');
    migrationComplete = true;

    return {
      indexedDB: { fs: migratedFs, blobs: migratedBlobs },
      localStorage: { keysMigrated },
      version: MIGRATION_VERSION,
    };
  })();

  return migrationPromise;
}

/**
 * Resets migration state (for testing only)
 */
export function resetMigrationState(): void {
  migrationComplete = false;
  migrationPromise = null;
  localStorage.removeItem(MIGRATION_KEY);
}
