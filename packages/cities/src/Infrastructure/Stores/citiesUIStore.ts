/**
 * citiesUIStore — ephemeral UI state for the cities package
 *
 * Holds transient UI state that must NOT trigger deck.gl layer rebuilds:
 * - filterPanelOpen: whether the BuildingFilterControl panel is expanded
 * - draftFilters: in-flight numeric/text filter values while a slider is being
 *   dragged. These are local-only — committed to citiesStore only on drag end.
 *
 * Keeping this separate from citiesStore means DeckGLMap never re-renders during
 * slider drag (it only reads the committed buildingFilters from citiesStore).
 */
import { create } from 'zustand';
import type { NumericFilterValue } from '../Adapters/applyBuildingFilters';

interface CitiesUIState {
  filterPanelOpen: boolean;
  /** key → in-flight numeric value during slider drag (not yet committed) */
  draftNumericFilters: Record<string, NumericFilterValue>;
}

interface CitiesUIActions {
  setFilterPanelOpen: (open: boolean) => void;
  toggleFilterPanel: () => void;
  setDraftNumericFilter: (key: string, value: NumericFilterValue) => void;
  clearDraftNumericFilter: (key: string) => void;
  clearAllDraftFilters: () => void;
}

export const useCitiesUIStore = create<CitiesUIState & CitiesUIActions>(set => ({
  filterPanelOpen: false,
  draftNumericFilters: {},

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
}));
