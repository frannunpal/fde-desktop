import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * Store for temporary snapshots used by the `useIsDirty` hook.
 * Each app (identified by a unique string id) can store its own snapshot.
 * Snapshots are persisted to `localStorage` so they survive page reloads.
 */
interface AppTempMemoryState {
  /** Mapping of appId → snapshot (any serializable value) */
  snapshots: Record<string, unknown>;
  /** Set a snapshot for a given appId */
  setSnapshot: (appId: string, snapshot: unknown) => void;
  /** Retrieve a snapshot for a given appId */
  getSnapshot: (appId: string) => unknown | null;
  /** Clear the snapshot for a given appId */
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
      name: 'fran-desktop:appTempMemory', // storage key
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
