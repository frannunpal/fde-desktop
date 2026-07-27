/**
 * App Temp Memory Store
 *
 * REFERENCE IMPLEMENTATION for simple Zustand persist pattern.
 * Uses the standard persist + createJSONStorage pattern directly.
 *
 * Keep this store as a reference example for the full pattern.
 * For new stores, consider using createPersistedStore factory from
 * './factories/createPersistedStore' for simpler boilerplate.
 *
 * Use raw persist() when you need:
 * - Simple localStorage without complex logic
 * - Reference pattern documentation
 *
 * Use createPersistedStore factory when:
 * - You want less boilerplate
 * - You need paused-aware storage
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createUserScopedStorage } from '../utils/createUserScopedStorage';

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
      storage: createUserScopedStorage(),
      version: 0,
      migrate: (persisted: unknown) => {
        return persisted as AppTempMemoryState;
      },
    },
  ),
);
