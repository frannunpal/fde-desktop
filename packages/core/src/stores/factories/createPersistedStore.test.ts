import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createPersistedStore,
  createPausedAwareStorage,
  createLocalStorage,
  pausePersist,
  resumePersist,
  isPersistPaused,
  isSerializable,
} from './createPersistedStore';

describe('createPersistedStore', () => {
  // Mock localStorage
  const mockStorage = {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    length: 0,
    key: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('basic store creation', () => {
    interface TestState {
      value: string;
      count: number;
      setValue: (v: string) => void;
      increment: () => void;
    }

    it('should create a persisted store', () => {
      const useTestStore = createPersistedStore<TestState>({
        name: 'test-store-basic',
        storage: mockStorage as unknown as Storage,
        createState: set => ({
          value: '',
          count: 0,
          setValue: value => set({ value }),
          increment: () => set(s => ({ count: s.count + 1 })),
        }),
      });

      expect(useTestStore.getState().value).toBe('');
      expect(useTestStore.getState().count).toBe(0);

      useTestStore.getState().increment();
      expect(useTestStore.getState().count).toBe(1);
    });

    it('should persist to storage', () => {
      const useTestStore = createPersistedStore<TestState>({
        name: 'test-store-persist',
        storage: mockStorage as unknown as Storage,
        createState: set => ({
          value: '',
          count: 0,
          setValue: value => set({ value }),
          increment: () => set(s => ({ count: s.count + 1 })),
        }),
      });

      useTestStore.getState().setValue('tested');
      // The persist middleware calls setItem
      expect(mockStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('with partialize', () => {
    interface PartialState {
      persistMe: string;
      dontPersist: number;
      setPersistMe: (v: string) => void;
      setDontPersist: (n: number) => void;
    }

    it('should partialize state for persistence', () => {
      const usePartialStore = createPersistedStore<PartialState, Pick<PartialState, 'persistMe'>>({
        name: 'test-partialize',
        storage: mockStorage as unknown as Storage,
        partialize: state => ({ persistMe: state.persistMe }),
        createState: set => ({
          persistMe: '',
          dontPersist: 0,
          setPersistMe: v => set({ persistMe: v }),
          setDontPersist: n => set({ dontPersist: n }),
        }),
      });

      // State should work normally
      usePartialStore.getState().setPersistMe('hello');
      usePartialStore.getState().setDontPersist(42);

      expect(usePartialStore.getState().persistMe).toBe('hello');
      expect(usePartialStore.getState().dontPersist).toBe(42);
    });
  });

  describe('paused-aware storage', () => {
    interface PausedState {
      value: string;
      setValue: (v: string) => void;
    }

    it('should create paused-aware storage', () => {
      const storeKey = 'test-paused-store';
      const _usePausedStore = createPersistedStore<PausedState>({
        name: storeKey,
        storage: mockStorage as unknown as Storage,
        pausedAware: true,
        createState: set => ({
          value: '',
          setValue: v => set({ value: v }),
        }),
      });

      // Initially not paused
      expect(isPersistPaused(storeKey)).toBe(false);

      // Pause persistence
      pausePersist(storeKey);
      expect(isPersistPaused(storeKey)).toBe(true);

      // Resume persistence
      resumePersist(storeKey);
      expect(isPersistPaused(storeKey)).toBe(false);
    });
  });
});

describe('createPausedAwareStorage', () => {
  const mockStorage = {
    getItem: vi.fn(() => null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create storage that passes through when not paused', () => {
    const storeKey = 'test-paused-storage';
    const storage = createPausedAwareStorage(storeKey, mockStorage as unknown as Storage);

    storage.setItem('test-key', 'test-value');
    // createJSONStorage JSON-stringifies values
    expect(mockStorage.setItem).toHaveBeenCalledWith('test-key', '"test-value"');
  });

  it('should block writes when paused', () => {
    const storeKey = 'test-paused-blocked';
    const storage = createPausedAwareStorage(storeKey, mockStorage as unknown as Storage);

    pausePersist(storeKey);
    storage.setItem('test-key', 'test-value');
    expect(mockStorage.setItem).not.toHaveBeenCalled();
  });

  it('should allow writes after resume', () => {
    const storeKey = 'test-paused-resume';
    const storage = createPausedAwareStorage(storeKey, mockStorage as unknown as Storage);

    pausePersist(storeKey);
    storage.setItem('blocked-key', 'blocked-value');
    expect(mockStorage.setItem).not.toHaveBeenCalled();

    resumePersist(storeKey);
    storage.setItem('allowed-key', 'allowed-value');
    // createJSONStorage JSON-stringifies values
    expect(mockStorage.setItem).toHaveBeenCalledWith('allowed-key', '"allowed-value"');
  });

  it('should always allow reads', () => {
    const storeKey = 'test-paused-reads';
    const storage = createPausedAwareStorage(storeKey, mockStorage as unknown as Storage);

    pausePersist(storeKey);
    storage.getItem('test-key');
    expect(mockStorage.getItem).toHaveBeenCalledWith('test-key');
  });
});

describe('createLocalStorage', () => {
  it('should create JSON storage wrapper', () => {
    const mockStorage = {
      getItem: vi.fn(() => '{"value":"test"}'),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    } as unknown as Storage;

    const storage = createLocalStorage(mockStorage);
    // The storage is a StateStorage object
    expect(storage.getItem).toBeDefined();
    expect(storage.setItem).toBeDefined();
    expect(storage.removeItem).toBeDefined();
  });
});

describe('isSerializable', () => {
  it('should return true for serializable values', () => {
    expect(isSerializable(null)).toBe(true);
    expect(isSerializable(undefined)).toBe(true);
    expect(isSerializable('string')).toBe(true);
    expect(isSerializable(42)).toBe(true);
    expect(isSerializable(true)).toBe(true);
    expect(isSerializable({ key: 'value' })).toBe(true);
    expect(isSerializable([1, 2, 3])).toBe(true);
  });

  it('should return false for non-serializable values', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(isSerializable(circular)).toBe(false);
  });
});

describe('pausePersist/resumePersist', () => {
  it('should handle unknown store keys gracefully', () => {
    // Should not throw
    pausePersist('unknown-store');
    resumePersist('unknown-store');
    expect(isPersistPaused('unknown-store')).toBe(false);
  });
});
