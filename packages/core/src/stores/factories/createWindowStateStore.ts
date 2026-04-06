import { create } from 'zustand';

/**
 * Creates a Zustand store for window-scoped state.
 * Each window gets its own state slice, identified by windowId.
 *
 * @template T - The state shape for each window
 * @param defaultState - Default state values for new windows
 *
 * @example
 * // Create a store for window state
 * interface MyWindowState {
 *   isDirty: boolean;
 *   someValue: string;
 * }
 *
 * const DEFAULT_STATE: MyWindowState = {
 *   isDirty: false,
 *   someValue: '',
 * };
 *
 * const useMyStore = createWindowStateStore(DEFAULT_STATE);
 *
 * // Use in component
 * const state = useMyStore(s => s.states[windowId]) ?? DEFAULT_STATE;
 * useMyStore.getState().actions.setState(windowId, { isDirty: true });
 */
export function createWindowStateStore<T extends object>(defaultState: T) {
  return create<{
    states: Record<string, T>;
    actions: {
      getState: (id: string) => T;
      setState: (id: string, updates: Partial<T>) => void;
      reset: (id: string) => void;
    };
  }>((set, get) => ({
    states: {},
    actions: {
      getState: (id: string) => get().states[id] ?? defaultState,
      setState: (id: string, updates: Partial<T>) => {
        set(s => ({
          states: {
            ...s.states,
            [id]: { ...(s.states[id] ?? defaultState), ...updates },
          },
        }));
      },
      reset: (id: string) => {
        set(s => ({
          states: { ...s.states, [id]: defaultState },
        }));
      },
    },
  }));
}

/**
 * Creates a Zustand store for window-scoped dirty state.
 * Includes optimization to skip updates when value hasn't changed.
 *
 * @example
 * const useMyStore = createDirtyStateStore();
 *
 * // In component
 * const isDirty = useMyStore(s => s.states[windowId]?.isDirty ?? false);
 * useMyStore.getState().setIsDirty(windowId, true);
 */
export function createDirtyStateStore() {
  const DEFAULT_STATE = { isDirty: false };

  return create<{
    states: Record<string, typeof DEFAULT_STATE>;
    getIsDirty: (windowId: string) => boolean;
    setIsDirty: (windowId: string, isDirty: boolean) => void;
    reset: (windowId: string) => void;
  }>((set, get) => ({
    states: {},

    getIsDirty: (windowId: string) => get().states[windowId]?.isDirty ?? false,

    setIsDirty: (windowId: string, isDirty: boolean) => {
      const currentIsDirty = get().states[windowId]?.isDirty ?? false;
      if (currentIsDirty === isDirty) return;
      set(s => ({
        states: {
          ...s.states,
          [windowId]: { ...(s.states[windowId] ?? DEFAULT_STATE), isDirty },
        },
      }));
    },

    reset: (windowId: string) => {
      set(s => ({
        states: { ...s.states, [windowId]: DEFAULT_STATE },
      }));
    },
  }));
}

/**
 * Options for creating a window state store with dirty tracking.
 */
interface WindowStateWithDirtyOptions<T extends object> {
  defaultState: T;
  getDirtyValue: (state: T) => boolean;
}

/**
 * Creates a window state store with optimized dirty tracking.
 * Skips state updates when the dirty value hasn't changed.
 *
 * @template T - The state shape for each window (must include isDirty or similar)
 *
 * @example
 * interface NotesWindowState {
 *   isDirty: boolean;
 *   contentLoaded: boolean;
 * }
 *
 * const useNotesStore = createWindowStateStoreWithDirty<NotesWindowState>({
 *   defaultState: { isDirty: false, contentLoaded: false },
 *   getDirtyValue: (s) => s.isDirty,
 * });
 *
 * // Use setters for state properties
 * useNotesStore.getState().setIsDirty(windowId, true);
 */
export function createWindowStateStoreWithDirty<T extends object>(
  options: WindowStateWithDirtyOptions<T>,
) {
  const { defaultState, getDirtyValue } = options;

  return create<{
    states: Record<string, T>;
    getState: (id: string) => T;
    setState: (id: string, updates: Partial<T>) => void;
    getIsDirty: (windowId: string) => boolean;
    setIsDirty: (windowId: string, isDirty: boolean) => void;
    reset: (windowId: string) => void;
  }>((set, get) => ({
    states: {},

    getState: (id: string) => get().states[id] ?? defaultState,

    setState: (id: string, updates: Partial<T>) => {
      set(s => ({
        states: {
          ...s.states,
          [id]: { ...(s.states[id] ?? defaultState), ...updates },
        },
      }));
    },

    getIsDirty: (windowId: string) => {
      const state = get().states[windowId];
      return state ? getDirtyValue(state) : getDirtyValue(defaultState);
    },

    setIsDirty: (windowId: string, isDirty: boolean) => {
      const currentState = get().states[windowId] ?? defaultState;
      const currentIsDirty = getDirtyValue(currentState);
      if (currentIsDirty === isDirty) return;

      set(s => ({
        states: {
          ...s.states,
          [windowId]: { ...(s.states[windowId] ?? defaultState), isDirty },
        },
      }));
    },

    reset: (windowId: string) => {
      set(s => ({
        states: { ...s.states, [windowId]: defaultState },
      }));
    },
  }));
}
