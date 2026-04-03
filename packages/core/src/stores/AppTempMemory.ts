import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AppTempMemoryState {
  snapshots: Record<string, unknown>;
  setSnapshot: (appId: string, snapshot: unknown) => void;
  getSnapshot: (appId: string) => unknown | null;
  clearSnapshot: (appId: string) => void;
}

export const useAppTempMemoryStore = create<AppTempMemoryState>()(
  persist(
    (set, get) => ({
      snapshots: {},
      setSnapshot: (appId, snapshot) =>
        set(state => ({ snapshots: { ...state.snapshots, [appId]: snapshot } })),
      getSnapshot: appId => {
        const { snapshots } = get();
        return snapshots[appId] ?? null;
      },
      clearSnapshot: appId =>
        set(state => {
          const rest = { ...state.snapshots };
          delete rest[appId];
          return { snapshots: rest };
        }),
    }),
    {
      name: 'fde-desktop:appTempMemory',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
