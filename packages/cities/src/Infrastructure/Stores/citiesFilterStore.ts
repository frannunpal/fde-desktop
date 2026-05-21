/**
 * citiesFilterStore — Ephemeral filter and selection state for buildings
 *
 * Separated from citiesStore to prevent DeckGLMap re-renders when building
 * filters change. BuildingFilterControl and BuildingTooltipControl subscribe
 * to this store; DeckGLMap uses refs + imperative overlay updates.
 *
 * NOT persisted — filter state resets on page reload.
 *
 * Filter calculations are offloaded to a Web Worker via Comlink for
 * non-blocking UI performance. Falls back to main thread if unavailable.
 *
 * @see citiesUIStore.ts — pattern reference (simple Zustand without persist)
 */
import { create } from 'zustand';
import type { Building } from '../../Domain/Entities';
import type {
  BuildingFiltersState,
  BuildingFilterValue,
} from '../Adapters/applyBuildingFilters';
import { getBuildingFilterWorker } from '../Workers/BuildingFilterWorkerProxy';

// ============================================================================
// Types
// ============================================================================

export interface CitiesFilterState {
  /** Active building filters (field key → filter value) */
  buildingFilters: BuildingFiltersState;
  /** Currently selected building ID (for tooltip + orbit camera) */
  selectedBuildingId: string | null;
  /** Cached indices of buildings that pass current filters (for GPU filtering) */
  filteredBuildingIndices: number[];
  /** Text search query for future search-in-results */
  searchQuery: string;
  /** Whether any filter is currently active (derived, not set manually) */
  isFiltering: boolean;
}

export interface CitiesFilterActions {
  /** Set a single filter value by field key */
  setBuildingFilter: (key: string, value: BuildingFilterValue) => void;
  /** Clear all building filters and derived state */
  clearBuildingFilters: () => void;
  /** Set the selected building ID */
  setSelectedBuildingId: (id: string | null) => void;
  /** Set the search query text */
  setSearchQuery: (query: string) => void;
  /**
   * Recalculate filteredBuildingIndices and isFiltering from current filters
   * and the full buildings array. Offloads to Web Worker if available.
   * Should be called whenever buildings or buildingFilters change.
   */
  recalculateFilters: (buildings: Building[]) => Promise<void>;
  /** Reset everything to defaults */
  reset: () => void;
}

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_STATE: CitiesFilterState = {
  buildingFilters: {},
  selectedBuildingId: null,
  filteredBuildingIndices: [],
  searchQuery: '',
  isFiltering: false,
};

// ============================================================================
// Helpers
// ============================================================================

/** Derive isFiltering from current filter state */
function deriveIsFiltering(filters: BuildingFiltersState): boolean {
  return Object.values(filters).some(f => f.enabled);
}

// ============================================================================
// Store
// ============================================================================

export const useCitiesFilterStore = create<CitiesFilterState & CitiesFilterActions>(set => ({
  ...DEFAULT_STATE,

  setBuildingFilter: (key, value) =>
    set(state => ({
      buildingFilters: { ...state.buildingFilters, [key]: value },
    })),

  clearBuildingFilters: () =>
    set({
      buildingFilters: {},
      filteredBuildingIndices: [],
      isFiltering: false,
    }),

  setSelectedBuildingId: (id: string | null) => set({ selectedBuildingId: id }),

  setSearchQuery: (query: string) => set({ searchQuery: query }),

  recalculateFilters: async (buildings: Building[]) => {
    const state = useCitiesFilterStore.getState();

    // Compute isFiltering from current filter state
    const isFiltering = deriveIsFiltering(state.buildingFilters);
    set({ isFiltering });

    if (!isFiltering) {
      // No filters active — show all buildings
      set({
        filteredBuildingIndices: buildings.map((_, i) => i),
        isFiltering: false,
      });
      return;
    }

    try {
      const worker = getBuildingFilterWorker();
      const indices = await worker.applyFilters(buildings, state.buildingFilters);

      // Only update if the component is still mounted / state is still valid
      // (we compare against the current buildingFilters reference to avoid stale updates)
      const currentState = useCitiesFilterStore.getState();
      if (currentState.buildingFilters === state.buildingFilters) {
        set({
          filteredBuildingIndices: indices,
          isFiltering: false,
        });
      }
    } catch (error) {
      console.error('[citiesFilterStore] Filter calculation failed:', error);
      set({ isFiltering: false });
    }
  },

  reset: () => set(DEFAULT_STATE),
}));
