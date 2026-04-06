import { create } from 'zustand';
import type { LauncherFolder } from '../../../domain/entities/LauncherFolder';

interface MenuEditWindowState {
  isDirty: boolean;
  snapshot: LauncherFolder[] | null;
}

interface MenuEditStore {
  windows: Record<string, MenuEditWindowState>;
  reset: (windowId: string) => void;
  setIsDirty: (windowId: string, isDirty: boolean) => void;
  takeSnapshot: (windowId: string, folders: LauncherFolder[]) => void;
  getSnapshot: (windowId: string) => LauncherFolder[] | null;
}

export const useMenuEditStore = create<MenuEditStore>((set, get) => ({
  windows: {},

  reset: windowId => {
    set(state => ({
      windows: {
        ...state.windows,
        [windowId]: { isDirty: false, snapshot: null },
      },
    }));
  },

  setIsDirty: (windowId, isDirty) => {
    set(state => {
      const windowState = state.windows[windowId];
      if (windowState?.isDirty === isDirty) return state;
      return {
        windows: {
          ...state.windows,
          [windowId]: { ...windowState, isDirty },
        },
      };
    });
  },

  takeSnapshot: (windowId, folders) => {
    set(state => ({
      windows: {
        ...state.windows,
        [windowId]: { isDirty: false, snapshot: folders },
      },
    }));
  },

  getSnapshot: windowId => {
    return get().windows[windowId]?.snapshot ?? null;
  },
}));

export const useIsDirty = (windowId: string): boolean => {
  return useMenuEditStore(state => state.windows[windowId]?.isDirty ?? false);
};
