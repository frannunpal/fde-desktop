import { create } from 'zustand';

interface NotesWindowState {
  isDirty: boolean;
  contentLoaded: boolean;
}

interface NotesStore {
  states: Record<string, NotesWindowState>;

  getIsDirty: (windowId: string) => boolean;
  setIsDirty: (windowId: string, isDirty: boolean) => void;
  getContentLoaded: (windowId: string) => boolean;
  setContentLoaded: (windowId: string, loaded: boolean) => void;
  reset: (windowId: string) => void;
}

const DEFAULT_STATE: NotesWindowState = {
  isDirty: false,
  contentLoaded: false,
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

  getContentLoaded: windowId => get().states[windowId]?.contentLoaded ?? false,

  setContentLoaded: (windowId, loaded) => {
    set(s => ({
      states: {
        ...s.states,
        [windowId]: { ...(s.states[windowId] ?? DEFAULT_STATE), contentLoaded: loaded },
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

export const useContentLoaded = (windowId: string) =>
  useNotesStore(s => s.states[windowId]?.contentLoaded ?? false);
