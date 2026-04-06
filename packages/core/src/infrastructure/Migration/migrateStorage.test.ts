// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
  };
})();

globalThis.localStorage = localStorageMock;

const MIGRATION_KEY = 'fde-desktop:migration-version';

describe('Storage Migration', () => {
  beforeEach(async () => {
    localStorageMock.clear();
    const mod = await import('./migrateStorage');
    mod.resetMigrationState();
  });

  describe('localStorage migration', () => {
    it('should migrate fran-desktop key to fde-desktop', async () => {
      localStorageMock.setItem('fran-desktop', '{"windows":[]}');

      const { migrateStorage } = await import('./migrateStorage');
      await migrateStorage();

      expect(localStorageMock.getItem('fde-desktop')).toBe('{"windows":[]}');
      expect(localStorageMock.getItem('fran-desktop')).toBeNull();
    });

    it('should migrate fran-desktop:settings to fde-desktop:settings', async () => {
      localStorageMock.setItem('fran-desktop:settings', '{"theme":"dark"}');

      const { migrateStorage } = await import('./migrateStorage');
      await migrateStorage();

      expect(localStorageMock.getItem('fde-desktop:settings')).toBe('{"theme":"dark"}');
      expect(localStorageMock.getItem('fran-desktop:settings')).toBeNull();
    });

    it('should migrate fran-desktop:language to fde-desktop:language', async () => {
      localStorageMock.setItem('fran-desktop:language', 'es');

      const { migrateStorage } = await import('./migrateStorage');
      await migrateStorage();

      expect(localStorageMock.getItem('fde-desktop:language')).toBe('es');
      expect(localStorageMock.getItem('fran-desktop:language')).toBeNull();
    });

    it('should migrate fran-desktop:version to fde-desktop:version', async () => {
      localStorageMock.setItem('fran-desktop:version', '{"sha":"abc123"}');

      const { migrateStorage } = await import('./migrateStorage');
      await migrateStorage();

      expect(localStorageMock.getItem('fde-desktop:version')).toBe('{"sha":"abc123"}');
      expect(localStorageMock.getItem('fran-desktop:version')).toBeNull();
    });

    it('should migrate multiple keys', async () => {
      localStorageMock.setItem('fran-desktop', '{"windows":[]}');
      localStorageMock.setItem('fran-desktop:settings', '{"theme":"dark"}');
      localStorageMock.setItem('fran-desktop:language', 'es');
      localStorageMock.setItem('unrelated-key', 'value');

      const { migrateStorage } = await import('./migrateStorage');
      const result = await migrateStorage();

      expect(localStorageMock.getItem('fde-desktop')).toBe('{"windows":[]}');
      expect(localStorageMock.getItem('fde-desktop:settings')).toBe('{"theme":"dark"}');
      expect(localStorageMock.getItem('fde-desktop:language')).toBe('es');
      expect(localStorageMock.getItem('unrelated-key')).toBe('value');
      expect(localStorageMock.getItem('fran-desktop')).toBeNull();
      expect(localStorageMock.getItem('fran-desktop:settings')).toBeNull();
      expect(result.localStorage.keysMigrated).toBe(3);
    });

    it('should set migration version after migration', async () => {
      const { migrateStorage } = await import('./migrateStorage');
      await migrateStorage();

      expect(localStorageMock.getItem(MIGRATION_KEY)).toBe('1');
    });

    it('should not overwrite existing new key if legacy key exists', async () => {
      localStorageMock.setItem('fde-desktop:settings', '{"theme":"new"}');
      localStorageMock.setItem('fran-desktop:settings', '{"theme":"old"}');

      const { migrateStorage } = await import('./migrateStorage');
      await migrateStorage();

      expect(localStorageMock.getItem('fde-desktop:settings')).toBe('{"theme":"new"}');
      expect(localStorageMock.getItem('fran-desktop:settings')).toBeNull();
    });
  });
});
