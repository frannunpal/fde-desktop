/**
 * BuildingFilterOverlay — Non-Mapbox version of BuildingFilterControl
 *
 * Wraps the existing BuildingFilterPanel in a plain div positioned
 * absolutely over the ThreeMap canvas. Same filter UI, no Mapbox IControl.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { useCitiesUIStore } from '../../../Infrastructure/Stores/citiesUIStore';
import { useCitiesInteractions } from '../../Hooks/useCitiesInteractions';
import { discoverBuildingFields } from '../../../Infrastructure/Adapters/buildingFieldRegistry';
import type { BuildingFieldDef } from '../../../Infrastructure/Adapters/buildingFieldRegistry';
import {
  applyBuildingFilters,
  countActiveFilters,
  createDefaultFilterState,
} from '../../../Infrastructure/Adapters/applyBuildingFilters';
import type {
  BuildingFilterValue,
  CategoricalFilterValue,
  NumericFilterValue,
  TextFilterValue,
} from '../../../Infrastructure/Adapters/applyBuildingFilters';
import { BuildingFilterPanel } from '../DeckGLMap/BuildingFilterControl';

/**
 * Standalone filter overlay — renders the filter panel in a positioned div.
 * Drop-in replacement for BuildingFilterControl when no Mapbox is available.
 */
export function BuildingFilterOverlay() {
  const filterPanelOpen = useCitiesUIStore(s => s.filterPanelOpen);
  const toggleFilterPanel = useCitiesUIStore(s => s.toggleFilterPanel);
  const draftNumericFilters = useCitiesUIStore(s => s.draftNumericFilters);
  const setDraftNumericFilter = useCitiesUIStore(s => s.setDraftNumericFilter);
  const clearDraftNumericFilter = useCitiesUIStore(s => s.clearDraftNumericFilter);
  const clearAllDraftFilters = useCitiesUIStore(s => s.clearAllDraftFilters);

  // --- Store ---
  const buildings = useCitiesStore(s => s.buildings);
  const buildingFilters = useCitiesFilterStore(s => s.buildingFilters);
  const selectedBuildingId = useCitiesFilterStore(s => s.selectedBuildingId);
  const { handleBuildingSelect } = useCitiesInteractions();

  // --- Stable callbacks ---
  const onSetFilter = useCallback((key: string, value: BuildingFilterValue) => {
    useCitiesFilterStore.getState().setBuildingFilter(key, value);
  }, []);

  const onResetFilters = useCallback(() => {
    useCitiesFilterStore.getState().clearBuildingFilters();
    clearAllDraftFilters();
  }, [clearAllDraftFilters]);
  void onResetFilters;

  // --- Field definitions ---
  const fields = useMemo<BuildingFieldDef[]>(() => {
    const sample = buildings[0];
    return discoverBuildingFields(sample);
  }, [buildings]);

  // --- Initialize default filters ---
  const initializedRef = useRef(false);
  useEffect(() => {
    if (
      buildings.length > 0 &&
      !initializedRef.current &&
      Object.keys(buildingFilters).length === 0
    ) {
      const defaults = createDefaultFilterState(fields);
      for (const [key, value] of Object.entries(defaults)) {
        useCitiesFilterStore.getState().setBuildingFilter(key, value);
      }
      initializedRef.current = true;
    }
  }, [buildings, buildingFilters, fields]);

  // --- Filtered count ---
  const filteredBuildings = useMemo(
    () => applyBuildingFilters(buildings, buildingFilters),
    [buildings, buildingFilters],
  );

  const activeCount = useMemo(() => countActiveFilters(buildingFilters), [buildingFilters]);

  // --- Compute unique values ---
  const fieldValues = useMemo<Record<string, string[]>>(() => {
    const result: Record<string, string[]> = {};
    for (const field of fields) {
      const values = new Set<string>();
      for (const b of buildings) {
        const val = (b as any)[field.key] ?? b.attributes?.[field.key as keyof typeof b.attributes];
        if (val != null && val !== '') values.add(String(val));
      }
      if (field.type === 'categorical') {
        const all = new Set<string>();
        for (const opt of field.options ?? []) all.add(opt);
        for (const v of values) all.add(v);
        result[field.key] = Array.from(all);
      } else {
        result[field.key] = Array.from(values).sort();
      }
    }
    return result;
  }, [fields, buildings]);

  // --- Filter value helpers ---
  const getCategorical = useCallback(
    (key: string): CategoricalFilterValue => {
      const f = buildingFilters[key] as CategoricalFilterValue | undefined;
      return f ?? { enabled: false, values: [] };
    },
    [buildingFilters],
  );

  const getNumeric = useCallback(
    (key: string): NumericFilterValue => {
      const f = buildingFilters[key] as NumericFilterValue | undefined;
      const field = fields.find(ff => ff.key === key);
      return f ?? { enabled: false, min: field?.range?.min ?? 0, max: field?.range?.max ?? 1000 };
    },
    [buildingFilters, fields],
  );

  const getText = useCallback(
    (key: string): TextFilterValue => {
      const f = buildingFilters[key] as TextFilterValue | undefined;
      return f ?? { enabled: false, value: '' };
    },
    [buildingFilters],
  );

  const onCommitNumericFilter = useCallback(
    (key: string, value: BuildingFilterValue) => {
      clearDraftNumericFilter(key);
      useCitiesFilterStore.getState().setBuildingFilter(key, value);
    },
    [clearDraftNumericFilter],
  );

  const onReset = useCallback(() => {
    useCitiesFilterStore.getState().clearBuildingFilters();
    clearAllDraftFilters();
  }, [clearAllDraftFilters]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        right: 8,
        zIndex: 10,
        pointerEvents: 'auto',
      }}
    >
      <BuildingFilterPanel
        open={filterPanelOpen}
        onToggle={toggleFilterPanel}
        activeCount={activeCount}
        fields={fields}
        fieldValues={fieldValues}
        buildings={buildings}
        filteredBuildings={filteredBuildings}
        filteredCount={filteredBuildings.length}
        selectedBuildingId={selectedBuildingId}
        buildingFilters={buildingFilters}
        draftNumericFilters={draftNumericFilters}
        getCategorical={getCategorical}
        getNumeric={getNumeric}
        getText={getText}
        onSetFilter={onSetFilter}
        onDraftNumericFilter={setDraftNumericFilter}
        onCommitNumericFilter={onCommitNumericFilter}
        onReset={onReset}
        onSelectBuilding={handleBuildingSelect}
      />
    </div>
  );
}
