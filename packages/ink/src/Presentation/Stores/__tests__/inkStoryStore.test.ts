import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useInkStoryPersistStore, useInkStoryPersistence } from '../inkStoryStore';

// Mock localStorage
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
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
});

describe('inkStoryStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useInkStoryPersistStore.setState({
      storyId: null,
      savedJson: null,
      lastUpdated: null,
    });
  });

  describe('useInkStoryPersistStore', () => {
    it('should have correct initial state', () => {
      const state = useInkStoryPersistStore.getState();
      expect(state.storyId).toBe(null);
      expect(state.savedJson).toBe(null);
      expect(state.lastUpdated).toBe(null);
    });

    it('should save story state', () => {
      const { saveStoryState } = useInkStoryPersistStore.getState();
      const testJson = '{"test": "data"}';
      
      saveStoryState('test-story-id', testJson);
      
      const state = useInkStoryPersistStore.getState();
      expect(state.storyId).toBe('test-story-id');
      expect(state.savedJson).toBe(testJson);
      expect(state.lastUpdated).toBeGreaterThan(0);
    });

    it('should load story state', () => {
      const { saveStoryState, loadStoryState } = useInkStoryPersistStore.getState();
      const testJson = '{"test": "data"}';
      
      saveStoryState('test-story-id', testJson);
      
      const loaded = loadStoryState();
      expect(loaded).not.toBeNull();
      expect(loaded?.storyId).toBe('test-story-id');
      expect(loaded?.savedJson).toBe(testJson);
    });

    it('should return null when loading with no saved state', () => {
      const { loadStoryState } = useInkStoryPersistStore.getState();
      
      const loaded = loadStoryState();
      expect(loaded).toBeNull();
    });

    it('should clear story state', () => {
      const { saveStoryState, clearStoryState } = useInkStoryPersistStore.getState();
      
      saveStoryState('test-story-id', '{"test": "data"}');
      clearStoryState();
      
      const state = useInkStoryPersistStore.getState();
      expect(state.storyId).toBe(null);
      expect(state.savedJson).toBe(null);
      expect(state.lastUpdated).toBe(null);
    });

    it('should check if has saved state', () => {
      const { saveStoryState, hasSavedState } = useInkStoryPersistStore.getState();
      
      expect(hasSavedState()).toBe(false);
      
      saveStoryState('test-story-id', '{"test": "data"}');
      
      expect(useInkStoryPersistStore.getState().hasSavedState()).toBe(true);
    });

    it('should get story id', () => {
      const { saveStoryState, getStoryId } = useInkStoryPersistStore.getState();
      
      expect(getStoryId()).toBe(null);
      
      saveStoryState('test-story-id', '{"test": "data"}');
      
      expect(useInkStoryPersistStore.getState().getStoryId()).toBe('test-story-id');
    });
  });

  describe('useInkStoryPersistence hook', () => {
    it('should return null when no state is saved', () => {
      const { result } = renderHook(() => useInkStoryPersistence('test-story'));
      const loaded = result.current.load();
      expect(loaded).toBeNull();
    });

    it('should save and load state', () => {
      const { result } = renderHook(() => useInkStoryPersistence('test-story'));
      const testJson = '{"chapter": 1, "text": "hello"}';
      
      act(() => {
        result.current.save(testJson);
      });
      
      const loaded = result.current.load();
      expect(loaded).toBe(testJson);
    });

    it('should return null for different story id', () => {
      const { result: result1 } = renderHook(() => useInkStoryPersistence('story-1'));
      const testJson = '{"chapter": 1}';
      
      act(() => {
        result1.current.save(testJson);
      });
      
      // Try to load with different story id
      const { result: result2 } = renderHook(() => useInkStoryPersistence('story-2'));
      const loaded = result2.current.load();
      
      expect(loaded).toBeNull();
    });

    it('should clear state', () => {
      const { result } = renderHook(() => useInkStoryPersistence('test-story'));
      const testJson = '{"chapter": 1}';
      
      act(() => {
        result.current.save(testJson);
      });
      expect(result.current.canLoad()).toBe(true);
      
      act(() => {
        result.current.clear();
      });
      
      expect(result.current.canLoad()).toBe(false);
      expect(result.current.load()).toBeNull();
    });

    it('should check canLoad for correct story', () => {
      const { result: result1 } = renderHook(() => useInkStoryPersistence('story-1'));
      const testJson = '{"chapter": 1}';
      
      act(() => {
        result1.current.save(testJson);
      });
      
      expect(result1.current.canLoad()).toBe(true);
      
      const { result: result2 } = renderHook(() => useInkStoryPersistence('story-2'));
      expect(result2.current.canLoad()).toBe(false);
    });

    it('should expose lastUpdated', () => {
      const { result } = renderHook(() => useInkStoryPersistence('test-story'));
      
      expect(result.current.lastUpdated).toBe(null);
      
      act(() => {
        result.current.save('{"test": "data"}');
      });
      
      expect(result.current.lastUpdated).not.toBe(null);
      expect(result.current.lastUpdated).toBeGreaterThan(0);
    });
  });
});