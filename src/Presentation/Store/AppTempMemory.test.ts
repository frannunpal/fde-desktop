// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useAppTempMemoryStore } = await import('@presentation/Store/AppTempMemory');

describe('AppTempMemory Store', () => {
  beforeEach(() => {
    localStorageMock.clear();
    useAppTempMemoryStore.setState({ snapshots: {} });
  });

  describe('setSnapshot', () => {
    it('should store a snapshot for a given appId', () => {
      const appId = 'test-app-1';
      const snapshot = { value: 42, name: 'test' };

      useAppTempMemoryStore.getState().setSnapshot(appId, snapshot);

      const stored = useAppTempMemoryStore.getState().getSnapshot(appId);
      expect(stored).toEqual(snapshot);
    });

    it('should overwrite an existing snapshot for the same appId', () => {
      const appId = 'test-app-2';

      useAppTempMemoryStore.getState().setSnapshot(appId, { value: 1 });
      useAppTempMemoryStore.getState().setSnapshot(appId, { value: 2 });

      const stored = useAppTempMemoryStore.getState().getSnapshot(appId);
      expect(stored).toEqual({ value: 2 });
    });

    it('should store multiple snapshots for different appIds', () => {
      useAppTempMemoryStore.getState().setSnapshot('app-1', { data: 'a' });
      useAppTempMemoryStore.getState().setSnapshot('app-2', { data: 'b' });

      expect(useAppTempMemoryStore.getState().getSnapshot('app-1')).toEqual({ data: 'a' });
      expect(useAppTempMemoryStore.getState().getSnapshot('app-2')).toEqual({ data: 'b' });
    });
  });

  describe('getSnapshot', () => {
    it('should return null for a non-existent appId', () => {
      const result = useAppTempMemoryStore.getState().getSnapshot('non-existent');
      expect(result).toBeNull();
    });

    it('should return the stored snapshot for an existing appId', () => {
      const appId = 'existing-app';
      const snapshot = { foo: 'bar' };

      useAppTempMemoryStore.getState().setSnapshot(appId, snapshot);

      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).toEqual(snapshot);
    });
  });

  describe('clearSnapshot', () => {
    it('should remove a snapshot for a given appId', () => {
      const appId = 'to-clear';

      useAppTempMemoryStore.getState().setSnapshot(appId, { data: 'test' });
      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).not.toBeNull();

      useAppTempMemoryStore.getState().clearSnapshot(appId);

      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).toBeNull();
    });

    it('should not affect other snapshots when clearing one', () => {
      useAppTempMemoryStore.getState().setSnapshot('keep', { data: 'keep' });
      useAppTempMemoryStore.getState().setSnapshot('remove', { data: 'remove' });

      useAppTempMemoryStore.getState().clearSnapshot('remove');

      expect(useAppTempMemoryStore.getState().getSnapshot('keep')).toEqual({ data: 'keep' });
      expect(useAppTempMemoryStore.getState().getSnapshot('remove')).toBeNull();
    });

    it('should handle clearing a non-existent appId gracefully', () => {
      expect(() => {
        useAppTempMemoryStore.getState().clearSnapshot('non-existent');
      }).not.toThrow();
    });
  });

  describe('persistence', () => {
    it('should persist snapshots to localStorage', () => {
      const appId = 'persist-test';
      const snapshot = { persisted: true };

      useAppTempMemoryStore.getState().setSnapshot(appId, snapshot);

      const storedState = localStorageMock.getItem('fran-desktop:appTempMemory');
      expect(storedState).not.toBeNull();
      const parsed = JSON.parse(storedState as string);
      expect(parsed.state.snapshots[appId]).toEqual(snapshot);
    });

    it('should restore snapshots from localStorage on store creation', async () => {
      const persistedData = {
        state: { snapshots: { 'restored-app': { restored: true } } },
        version: 0,
      };
      localStorageMock.setItem('fran-desktop:appTempMemory', JSON.stringify(persistedData));

      vi.resetModules();
      const { useAppTempMemoryStore: newStore } = await import('@presentation/Store/AppTempMemory');

      expect(newStore.getState().getSnapshot('restored-app')).toEqual({ restored: true });
    });
  });

  describe('complex data types', () => {
    it('should store and retrieve nested objects', () => {
      const appId = 'nested-obj';
      const snapshot = {
        user: { name: 'John', preferences: { theme: 'dark' } },
        items: [1, 2, 3],
      };

      useAppTempMemoryStore.getState().setSnapshot(appId, snapshot);

      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).toEqual(snapshot);
    });

    it('should store and retrieve arrays', () => {
      const appId = 'array-app';
      const snapshot = [1, 2, 3, { nested: true }];

      useAppTempMemoryStore.getState().setSnapshot(appId, snapshot);

      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).toEqual(snapshot);
    });

    it('should store and retrieve string values', () => {
      const appId = 'string-app';
      const snapshot = 'simple string content';

      useAppTempMemoryStore.getState().setSnapshot(appId, snapshot);

      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).toBe(snapshot);
    });

    it('should store and retrieve null values', () => {
      const appId = 'null-app';

      useAppTempMemoryStore.getState().setSnapshot(appId, null);

      expect(useAppTempMemoryStore.getState().getSnapshot(appId)).toBeNull();
    });
  });
});
