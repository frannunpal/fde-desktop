/**
 * BuildingFilterOverlay — Non-Mapbox version of BuildingFilterControl
 *
 * Wraps the existing BuildingFilterPanel in a plain div positioned
 * absolutely over the ThreeMap canvas. Same filter UI, no Mapbox IControl.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Box } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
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
import '../DeckGLMap/buildingFilterControl.css';
import classes from './BuildingFilterOverlay.module.css';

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
  const buildingFilters = useCitiesUIStore(s => s.buildingFilters);
  const selectedBuildingId = useCitiesUIStore(s => s.selectedBuildingId);
  const { handleBuildingSelect } = useCitiesInteractions();
  const fieldRangesRef = useRef<Record<string, { min: number; max: number }>>({});

  // --- Stable callbacks ---
  const onSetFilter = useCallback((key: string, value: BuildingFilterValue) => {
    useCitiesUIStore.getState().setBuildingFilter(key, value);
    // getState() is stable — no store re-render dependency needed
  }, []);

  const onResetFilters = useCallback(() => {
    useCitiesUIStore.getState().clearBuildingFilters();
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
        useCitiesUIStore.getState().setBuildingFilter(key, value);
      }
      initializedRef.current = true;
    }
  }, [buildings, buildingFilters, fields]);

  // --- Filtered count ---
  const filteredBuildings = useMemo(
    () => applyBuildingFilters(buildings, buildingFilters),
    [buildings, buildingFilters],
  );

  // Sync filtered indices to store so ThreeScene3D can filter buildings
  useEffect(() => {
    // Use recalculateFilters which handles Web Worker + fallback
    useCitiesUIStore.getState().recalculateFilters(buildings);
  }, [buildings, buildingFilters]);

  const activeCount = useMemo(() => countActiveFilters(buildingFilters), [buildingFilters]);

  // --- Compute unique values (using same dot-path resolver as filter engine) ---
  const fieldValues = useMemo<Record<string, string[]>>(() => {
    const result: Record<string, string[]> = {};
    for (const field of fields) {
      const values = new Set<string>();
      for (const b of buildings) {
        const parts = field.key.split('.');
        let val: unknown = b;
        for (const part of parts) {
          if (val == null || typeof val !== 'object') {
            val = undefined;
            break;
          }
          val = (val as Record<string, unknown>)[part];
        }
        if (val != null && val !== '') values.add(String(val));
      }
      if (field.type === 'categorical') {
        // Merge with predefined options to keep ordering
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

  // --- Compute dynamic numeric ranges from actual building data ---
  const dynamicRanges = useMemo<Record<string, { min: number; max: number }>>(() => {
    const ranges: Record<string, { min: number; max: number }> = {};
    for (const field of fields) {
      if (field.type !== 'numeric') continue;
      let dataMin = Infinity;
      let dataMax = -Infinity;
      for (const b of buildings) {
        const parts = field.key.split('.');
        let val: unknown = b;
        for (const part of parts) {
          if (val == null || typeof val !== 'object') {
            val = undefined;
            break;
          }
          val = (val as Record<string, unknown>)[part];
        }
        if (typeof val === 'number' && isFinite(val)) {
          if (val < dataMin) dataMin = val;
          if (val > dataMax) dataMax = val;
        }
      }
      const hint = field.range;
      ranges[field.key] = {
        min: dataMin === Infinity ? (hint?.min ?? 0) : dataMin,
        max: dataMax === -Infinity ? (hint?.max ?? 1000) : dataMax,
      };
    }
    return ranges;
  }, [fields, buildings]);

  // --- Merge dynamic ranges into fields before passing to panel ---
  const fieldsWithRanges = useMemo(
    () =>
      fields.map(f => ({
        ...f,
        range: dynamicRanges[f.key] ?? f.range,
      })),
    [fields, dynamicRanges],
  );

  // --- Re-initialize filter defaults with dynamic ranges ---
  useEffect(() => {
    if (buildings.length === 0 || !initializedRef.current) return;
    const defaults = createDefaultFilterState(fieldsWithRanges);
    for (const [key, value] of Object.entries(defaults)) {
      const current = buildingFilters[key];
      // Only update if this field's range changed (first-time dynamic init)
      if (current && 'min' in current && 'max' in value) {
        const oldHint = fieldRangesRef.current[key];
        if (oldHint === undefined) {
          fieldRangesRef.current[key] = { min: current.min, max: current.max };
          if (current.min !== value.min || current.max !== value.max) {
            useCitiesUIStore.getState().setBuildingFilter(key, value);
          }
        }
      }
    }
  }, [fieldsWithRanges, buildings, buildingFilters]);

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
      useCitiesUIStore.getState().setBuildingFilter(key, value);
    },
    [clearDraftNumericFilter],
  );

  const onReset = useCallback(() => {
    useCitiesUIStore.getState().clearBuildingFilters();
    clearAllDraftFilters();
  }, [clearAllDraftFilters]);

  return (
    <Box className={classes.root}>
      <BuildingFilterPanel
        open={filterPanelOpen}
        onToggle={toggleFilterPanel}
        activeCount={activeCount}
        fields={fieldsWithRanges}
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
    </Box>
  );
}
