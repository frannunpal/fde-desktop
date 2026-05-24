/**
 * citiesUIStore — Ephemeral UI state for the cities package
 *
 * Holds transient UI state that must NOT trigger deck.gl layer rebuilds.
 * Consolidates: filter state (from citiesFilterStore), selection/hover
 * (from citiesStore), and panel UI state.
 *
 * Keeping this separate from citiesStore means DeckGLMap/ThreeRenderer
 * never re-render during slider drag (they only read committed state).
 *
 * NOT persisted — all UI state resets on page reload.
 *
 * @see citiesStore.ts — domain + persisted config
 */
import { create } from 'zustand';
import type { Building } from '../../Domain/Entities';
import type {
  BuildingFilterValue,
  BuildingFiltersState,
  NumericFilterValue,
} from '../Adapters/applyBuildingFilters';
import { getBuildingFilterWorker } from '../Workers/BuildingFilterWorkerProxy';

// ============================================================================
// Types
// ============================================================================

export interface CitiesUIState {
  // ─── Filter state ──────────────────────────────────────────────────────
  /** Active building filters (field key → filter value) */
  buildingFilters: BuildingFiltersState;
  /** Whether the filter panel is expanded */
  filterPanelOpen: boolean;
  /** key → in-flight numeric value during slider drag (not yet committed) */
  draftNumericFilters: Record<string, NumericFilterValue>;
  /** Cached indices of buildings that pass current filters (for GPU filtering) */
  filteredBuildingIndices: number[];
  /** Text search query for future search-in-results */
  searchQuery: string;
  /** Whether any filter is currently active */
  isFiltering: boolean;

  // ─── Selection / hover ─────────────────────────────────────────────────
  /** Currently selected building ID (for tooltip + orbit camera) */
  selectedBuildingId: string | null;
  /** Currently hovered building ID (for visual feedback on hover) */
  hoveredBuildingId: string | null;
}

export interface CitiesUIActions {
  // ─── Filter actions ────────────────────────────────────────────────────
  /** Set a single filter value by field key */
  setBuildingFilter: (key: string, value: BuildingFilterValue) => void;
  /** Clear all building filters and derived state */
  clearBuildingFilters: () => void;
  /** Open/close the filter panel */
  setFilterPanelOpen: (open: boolean) => void;
  /** Toggle the filter panel */
  toggleFilterPanel: () => void;
  /** Set an in-flight draft numeric filter value */
  setDraftNumericFilter: (key: string, value: NumericFilterValue) => void;
  /** Clear a single draft filter */
  clearDraftNumericFilter: (key: string) => void;
  /** Clear all draft filters */
  clearAllDraftFilters: () => void;
  /** Set the search query text */
  setSearchQuery: (query: string) => void;
  /**
   * Recalculate filteredBuildingIndices and isFiltering from current filters
   * and the full buildings array. Offloads to Web Worker if available.
   * Should be called whenever buildings or buildingFilters change.
   */
  recalculateFilters: (buildings: Building[]) => Promise<void>;

  // ─── Selection / hover actions ─────────────────────────────────────────
  /** Set the selected building ID (null to clear selection) */
  setSelectedBuildingId: (id: string | null) => void;
  /** Set the hovered building ID (null to clear) */
  setHoveredBuildingId: (id: string | null) => void;

  /** Reset everything to defaults */
  reset: () => void;
}

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_STATE: CitiesUIState = {
  // Filter
  buildingFilters: {},
  filterPanelOpen: false,
  draftNumericFilters: {},
  filteredBuildingIndices: [],
  searchQuery: '',
  isFiltering: false,
  // Selection / hover
  selectedBuildingId: null,
  hoveredBuildingId: null,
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

export const useCitiesUIStore = create<CitiesUIState & CitiesUIActions>(set => ({
  ...DEFAULT_STATE,

  // ─── Filter actions ───────────────────────────────────────────────────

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

  setFilterPanelOpen: open => set({ filterPanelOpen: open }),

  toggleFilterPanel: () => set(s => ({ filterPanelOpen: !s.filterPanelOpen })),

  setDraftNumericFilter: (key, value) =>
    set(s => ({ draftNumericFilters: { ...s.draftNumericFilters, [key]: value } })),

  clearDraftNumericFilter: key =>
    set(s => {
      const next = { ...s.draftNumericFilters };
      delete next[key];
      return { draftNumericFilters: next };
    }),

  clearAllDraftFilters: () => set({ draftNumericFilters: {} }),

  setSearchQuery: (query: string) => set({ searchQuery: query }),

  recalculateFilters: async (buildings: Building[]) => {
    const state = useCitiesUIStore.getState();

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
      const currentState = useCitiesUIStore.getState();
      if (currentState.buildingFilters === state.buildingFilters) {
        set({
          filteredBuildingIndices: indices,
          isFiltering: false,
        });
      }
    } catch (error) {
      console.error('[citiesUIStore] Filter calculation failed:', error);
      set({ isFiltering: false });
    }
  },

  // ─── Selection / hover actions ────────────────────────────────────────

  setSelectedBuildingId: (id: string | null) => set({ selectedBuildingId: id }),

  setHoveredBuildingId: (id: string | null) => set({ hoveredBuildingId: id }),

  // ─── Reset ────────────────────────────────────────────────────────────

  reset: () => set(DEFAULT_STATE),
}));
