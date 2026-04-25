import { createWindowStateStoreWithDirty } from '../../../stores/factories/createWindowStateStore';

interface NotesWindowState {
  isDirty: boolean;
  contentLoaded: boolean;
  snapshot: string | null; // Snapshot for save cycle
}

const DEFAULT_STATE: NotesWindowState = {
  isDirty: false,
  contentLoaded: false,
  snapshot: null,
};

const store = createWindowStateStoreWithDirty<NotesWindowState>({
  defaultState: DEFAULT_STATE,
  getDirtyValue: s => s.isDirty,
});

// Snapshot management methods
export const takeSnapshot = (windowId: string, content: string): void => {
  store.getState().setState(windowId, { isDirty: false, snapshot: content });
};

export const getSnapshot = (windowId: string): string | null => {
  return store.getState().getState(windowId).snapshot;
};

export const useNotesStore = store;

export const useIsDirty = (windowId: string) =>
  useNotesStore(s => s.states[windowId]?.isDirty ?? false);

export const useContentLoaded = (windowId: string) =>
  useNotesStore(s => s.states[windowId]?.contentLoaded ?? false);

export const setContentLoaded = (windowId: string, loaded: boolean) => {
  store.getState().setState(windowId, { contentLoaded: loaded });
};
