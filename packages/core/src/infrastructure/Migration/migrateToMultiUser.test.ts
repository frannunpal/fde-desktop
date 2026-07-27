import { describe, it, expect, beforeEach } from 'vitest';
import { migrateToMultiUser, resetMigrationState } from './migrateToMultiUser';

const MIGRATION_KEY = 'fde-desktop:migration-multiuser-version';

// Mock indexedDB — jsdom's indexedDB.open hangs, so we pass a no-op override
const mockIndexedDB = {} as IDBFactory;

describe('migrateToMultiUser', () => {
  beforeEach(() => {
    localStorage.clear();
    resetMigrationState();
  });

  it('migrates localStorage keys to default namespace', async () => {
    localStorage.setItem('fde-desktop', JSON.stringify({ windows: [] }));
    localStorage.setItem('fde-desktop:settings', JSON.stringify({ theme: 'dark' }));

    const result = await migrateToMultiUser(mockIndexedDB);

    expect(result.localStorageMigrated).toBe(2);
    expect(result.alreadyRan).toBe(false);
    expect(localStorage.getItem('fde-desktop:default')).toBe(JSON.stringify({ windows: [] }));
    expect(localStorage.getItem('fde-desktop:default:settings')).toBe(
      JSON.stringify({ theme: 'dark' }),
    );
  });

  it('does not overwrite existing default namespace data', async () => {
    localStorage.setItem('fde-desktop', JSON.stringify({ windows: [] }));
    localStorage.setItem('fde-desktop:default', JSON.stringify({ windows: ['existing'] }));

    await migrateToMultiUser(mockIndexedDB);

    expect(localStorage.getItem('fde-desktop:default')).toBe(
      JSON.stringify({ windows: ['existing'] }),
    );
  });

  it('returns alreadyRan=true on second call', async () => {
    await migrateToMultiUser(mockIndexedDB);
    const result = await migrateToMultiUser(mockIndexedDB);

    expect(result.alreadyRan).toBe(true);
    expect(result.localStorageMigrated).toBe(0);
  });

  it('marks migration version after completion', async () => {
    await migrateToMultiUser(mockIndexedDB);
    expect(localStorage.getItem(MIGRATION_KEY)).toBe('1');
  });

  it('handles empty localStorage gracefully', async () => {
    const result = await migrateToMultiUser(mockIndexedDB);
    expect(result.localStorageMigrated).toBe(0);
    expect(result.alreadyRan).toBe(false);
  });
});
