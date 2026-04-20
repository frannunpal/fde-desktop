import { createWindowStateStoreWithDirty } from '../../../stores/factories/createWindowStateStore';

interface NotesWindowState {
  isDirty: boolean;
  contentLoaded: boolean;
}

const DEFAULT_STATE: NotesWindowState = {
  isDirty: false,
  contentLoaded: false,
};

const store = createWindowStateStoreWithDirty<NotesWindowState>({
  defaultState: DEFAULT_STATE,
  getDirtyValue: s => s.isDirty,
});

export const useNotesStore = store;

export const useIsDirty = (windowId: string) =>
  useNotesStore(s => s.states[windowId]?.isDirty ?? false);

export const useContentLoaded = (windowId: string) =>
  useNotesStore(s => s.states[windowId]?.contentLoaded ?? false);

export const setContentLoaded = (windowId: string, loaded: boolean) => {
  store.getState().setState(windowId, { contentLoaded: loaded });
};
