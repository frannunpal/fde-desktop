/**
 * Cities Store - Zustand store with persistence
 *
 * Uses persist middleware to save UI state to localStorage.
 * Generation state is not persisted (runtime only).
 *
 * @see ACTION_PLAN.md - Fase 9
 * @see packages/core/src/stores/desktopStore.ts for pattern reference
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Building } from '../../domain/entities';
import type { TensorField } from '../../domain/geometry/TensorField';
import type { GeneratedMapData, GenerationPhase } from '../../application/interfaces/IMapGenerator';

// ============================================================================
// Types
// ============================================================================

/**
 * Generation state (runtime, not persisted)
 */
export interface GenerationState {
  status: 'idle' | 'generating' | 'done' | 'error';
  phase: GenerationPhase;
  progress: number;
  error: string | null;
}

/**
 * Full store state
 */
export interface CitiesState {
  // Persisted state
  seed: string;
  viewMode: '2d' | '3d' | 'debug';
  colorSchemeId: string;
  useRandomSeed: boolean; // If true, use Math.random() instead of seeded PRNG
  debugShowTensors: boolean;
  debugShowCenters: boolean;
  debugShowGridLines: boolean;
  tensorSpacing: number;

  // Runtime state
  generation: GenerationState;
  mapData: GeneratedMapData | null;
  buildings: Building[];
  tensorField: TensorField | null; // For debug view
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;
}

/**
 * Store actions
 */
export interface CitiesActions {
  // Persisted state setters
  setSeed: (seed: string) => void;
  setViewMode: (viewMode: '2d' | '3d' | 'debug') => void;
  setColorSchemeId: (colorSchemeId: string) => void;
  setUseRandomSeed: (useRandomSeed: boolean) => void;
  setDebugShowTensors: (show: boolean) => void;
  setDebugShowCenters: (show: boolean) => void;
  setDebugShowGridLines: (show: boolean) => void;
  setTensorSpacing: (spacing: number) => void;

  // Generation state setters
  setGenerationStatus: (status: GenerationState['status']) => void;
  setGenerationPhase: (phase: GenerationPhase, progress: number) => void;
  setGenerationError: (error: string | null) => void;
  setGenerationDone: (
    mapData: GeneratedMapData,
    buildings: Building[],
    tensorField: TensorField | null,
  ) => void;
  setTensorField: (tensorField: TensorField | null) => void;
  resetGeneration: () => void;

  // Building selection
  selectBuilding: (id: string | null) => void;
  hoverBuilding: (id: string | null) => void;

  // Reset
  reset: () => void;
}

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_GENERATION: GenerationState = {
  status: 'idle',
  phase: 'initializing',
  progress: 0,
  error: null,
};

const DEFAULT_STATE: CitiesState = {
  // Persisted
  seed: 'default-city',
  viewMode: '2d',
  colorSchemeId: 'default',
  useRandomSeed: false, // Default: deterministic generation
  debugShowTensors: true,
  debugShowCenters: true,
  debugShowGridLines: false,
  tensorSpacing: 50,

  // Runtime
  generation: DEFAULT_GENERATION,
  mapData: null,
  buildings: [],
  tensorField: null,
  selectedBuildingId: null,
  hoveredBuildingId: null,
};

// ============================================================================
// Store
// ============================================================================

export const useCitiesStore = create<CitiesState & CitiesActions>()(
  persist(
    set => ({
      ...DEFAULT_STATE,

      // Persisted state setters
      setSeed: (seed: string) => set({ seed }),
      setViewMode: (viewMode: '2d' | '3d' | 'debug') => set({ viewMode }),
      setColorSchemeId: (colorSchemeId: string) => set({ colorSchemeId }),
      setUseRandomSeed: (useRandomSeed: boolean) => set({ useRandomSeed }),
      setDebugShowTensors: (debugShowTensors: boolean) => set({ debugShowTensors }),
      setDebugShowCenters: (debugShowCenters: boolean) => set({ debugShowCenters }),
      setDebugShowGridLines: (debugShowGridLines: boolean) => set({ debugShowGridLines }),
      setTensorSpacing: (tensorSpacing: number) => set({ tensorSpacing }),

      // Generation state setters
      setGenerationStatus: status =>
        set(state => ({
          generation: { ...state.generation, status },
        })),

      setGenerationPhase: (phase, progress) =>
        set(state => ({
          generation: { ...state.generation, phase, progress },
        })),

      setGenerationError: error =>
        set(state => ({
          generation: { ...state.generation, status: 'error', error },
        })),

      setGenerationDone: (mapData, buildings, tensorField) =>
        set({
          generation: { status: 'done', phase: 'complete', progress: 1, error: null },
          mapData,
          buildings,
          tensorField,
          selectedBuildingId: null,
          hoveredBuildingId: null,
        }),

      setTensorField: (tensorField: TensorField | null) => set({ tensorField }),

      resetGeneration: () =>
        set({
          generation: DEFAULT_GENERATION,
          mapData: null,
          buildings: [],
          tensorField: null,
          selectedBuildingId: null,
          hoveredBuildingId: null,
        }),

      // Building selection
      selectBuilding: (selectedBuildingId: string | null) => set({ selectedBuildingId }),
      hoverBuilding: (hoveredBuildingId: string | null) => set({ hoveredBuildingId }),

      // Reset
      reset: () => set(DEFAULT_STATE),
    }),
    {
      name: 'cities-store',
      storage: createJSONStorage(() => {
        // Handle environments where localStorage is not available (test env, SSR, etc.)
        if (typeof localStorage === 'undefined') {
          // Return a noop storage that doesn't persist
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return localStorage;
      }),
      // Only persist UI preferences, not generated data
      partialize: state => ({
        seed: state.seed,
        viewMode: state.viewMode,
        colorSchemeId: state.colorSchemeId,
        useRandomSeed: state.useRandomSeed,
        debugShowTensors: state.debugShowTensors,
        debugShowCenters: state.debugShowCenters,
        debugShowGridLines: state.debugShowGridLines,
        tensorSpacing: state.tensorSpacing,
      }),
    },
  ),
);
