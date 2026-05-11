import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * InkStoryPersistence Store
 *
 * Persists ink story state automatically using zustand's persist middleware.
 * Saves state when history changes and loads state on initialize.
 */

export interface InkStoryPersistState {
  storyId: string | null;
  savedJson: string | null;
  lastUpdated: number | null;
}

export interface InkStoryPersistActions {
  saveStoryState: (storyId: string, savedJson: string) => void;
  loadStoryState: () => InkStoryPersistState | null;
  clearStoryState: () => void;
  getStoryId: () => string | null;
  hasSavedState: () => boolean;
}

export type InkStoryPersistStore = InkStoryPersistState & InkStoryPersistActions;

const STORAGE_KEY = 'fde-desktop:ink-story';

export const useInkStoryPersistStore = create<InkStoryPersistStore>()(
  persist(
    (set, get) => ({
      // Initial state
      storyId: null,
      savedJson: null,
      lastUpdated: null,

      // Actions
      saveStoryState: (storyId: string, savedJson: string) => {
        set({
          storyId,
          savedJson,
          lastUpdated: Date.now(),
        });
      },

      loadStoryState: () => {
        const state = get();
        if (state.savedJson && state.storyId) {
          return {
            storyId: state.storyId,
            savedJson: state.savedJson,
            lastUpdated: state.lastUpdated,
          };
        }
        return null;
      },

      clearStoryState: () => {
        set({
          storyId: null,
          savedJson: null,
          lastUpdated: null,
        });
      },

      getStoryId: () => get().storyId,

      hasSavedState: () => {
        const state = get();
        return state.savedJson !== null && state.storyId !== null;
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: 0,
      migrate: (persisted: unknown) => {
        return persisted as InkStoryPersistStore;
      },
    },
  ),
);

/**
 * Hook for auto-persisting ink story state.
 * Call this from components that use useInkStory to automatically
 * save/load the story state from localStorage.
 *
 * @param storyId - Unique identifier for the story
 * @returns Utility functions for managing persisted story state
 */
export function useInkStoryPersistence(storyId: string) {
  const { saveStoryState, loadStoryState, clearStoryState, hasSavedState, savedJson, lastUpdated } = useInkStoryPersistStore();

  const save = (jsonState: string) => {
    saveStoryState(storyId, jsonState);
  };

  const load = (): string | null => {
    const state = loadStoryState();
    if (state && state.storyId === storyId) {
      return state.savedJson;
    }
    return null;
  };

  const clear = () => {
    clearStoryState();
  };

  const canLoad = (): boolean => {
    return hasSavedState() && useInkStoryPersistStore.getState().storyId === storyId;
  };

  return {
    save,
    load,
    clear,
    canLoad,
    lastUpdated,
    savedJson,
  };
}