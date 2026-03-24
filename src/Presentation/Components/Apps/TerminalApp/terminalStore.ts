import { create } from 'zustand';

interface TerminalWindowState {
  scrollback: number;
  shell: string;
}

interface TerminalStore {
  states: Record<string, TerminalWindowState>;

  getScrollback: (windowId: string) => number;
  getShell: (windowId: string) => string;

  setScrollback: (windowId: string, scrollback: number) => void;
  setShell: (windowId: string, shell: string) => void;

  reset: (windowId: string) => void;
}

const DEFAULT_STATE: TerminalWindowState = {
  scrollback: 5000,
  shell: '/bin/zsh',
};

export const useTerminalStore = create<TerminalStore>((set, get) => ({
  states: {},

  getScrollback: id => get().states[id]?.scrollback ?? DEFAULT_STATE.scrollback,
  getShell: id => get().states[id]?.shell ?? DEFAULT_STATE.shell,

  setScrollback: (id, scrollback) =>
    set(s => ({
      states: {
        ...s.states,
        [id]: { ...(s.states[id] ?? DEFAULT_STATE), scrollback },
      },
    })),

  setShell: (id, shell) =>
    set(s => ({
      states: {
        ...s.states,
        [id]: { ...(s.states[id] ?? DEFAULT_STATE), shell },
      },
    })),

  reset: id =>
    set(s => ({
      states: { ...s.states, [id]: { ...DEFAULT_STATE } },
    })),
}));

export const useScrollback = (windowId: string) =>
  useTerminalStore(s => s.states[windowId]?.scrollback ?? DEFAULT_STATE.scrollback);

export const useShell = (windowId: string) =>
  useTerminalStore(s => s.states[windowId]?.shell ?? DEFAULT_STATE.shell);
