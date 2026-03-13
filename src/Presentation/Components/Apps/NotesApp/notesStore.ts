import { create } from 'zustand';

interface NotesWindowState {
  isDirty: boolean;
}

interface NotesStore {
  states: Record<string, NotesWindowState>;

  getIsDirty: (windowId: string) => boolean;
  setIsDirty: (windowId: string, isDirty: boolean) => void;
  reset: (windowId: string) => void;
}

const DEFAULT_STATE: NotesWindowState = {
  isDirty: false,
};

export const useNotesStore = create<NotesStore>((set, get) => ({
  states: {},

  getIsDirty: windowId => get().states[windowId]?.isDirty ?? false,

  setIsDirty: (windowId, isDirty) => {
    const currentIsDirty = get().states[windowId]?.isDirty ?? false;
    if (currentIsDirty === isDirty) return;
    set(s => ({
      states: {
        ...s.states,
        [windowId]: { ...(s.states[windowId] ?? DEFAULT_STATE), isDirty },
      },
    }));
  },

  reset: windowId => {
    set(s => ({
      states: { ...s.states, [windowId]: DEFAULT_STATE },
    }));
  },
}));

export const useIsDirty = (windowId: string) =>
  useNotesStore(s => s.states[windowId]?.isDirty ?? false);
