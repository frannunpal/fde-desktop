/**
 * BuildingFilterControl — Mapbox control widget for filtering buildings
 *
 * Renders as a Mapbox IControl at 'top-right', just below the geocoder.
 * Uses createPortal to render Mantine components inside the control container.
 *
 * Filter controls are dynamically generated from the building field registry,
 * so adding a new field to BuildingAttributes automatically adds its filter.
 *
 * @see buildingFieldRegistry.ts — add new fields here
 * @see applyBuildingFilters.ts — filter engine
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useControl } from 'react-map-gl/mapbox';
import {
  ActionIcon,
  Autocomplete,
  Badge,
  Box,
  Checkbox,
  CloseButton,
  Collapse,
  Group,
  RangeSlider,
  ScrollArea,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { IControl, Map as MapboxMap, ControlPosition } from 'mapbox-gl';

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
  BuildingFiltersState,
  CategoricalFilterValue,
  NumericFilterValue,
  TextFilterValue,
} from '../../../Infrastructure/Adapters/applyBuildingFilters';
import type { Building } from '../../../Domain/Entities';

// ============================================================================
// IControl implementation
// ============================================================================

class FilterControlImpl implements IControl {
  _container: HTMLDivElement | null = null;
  _map: MapboxMap | null = null;

  onAdd(map: MapboxMap): HTMLElement {
    this._map = map;
    const div = document.createElement('div');
    div.className = 'mapboxgl-ctrl mapboxgl-ctrl-group building-filter-ctrl';
    this._container = div;
    return div;
  }

  onRemove(): void {
    this._container?.parentNode?.removeChild(this._container);
    this._container = null;
    this._map = null;
  }

  getDefaultPosition(): ControlPosition {
    return 'top-right';
  }
}

// ============================================================================
// Filter Control Component
// ============================================================================

export function BuildingFilterControl() {
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);
  const filterPanelOpen = useCitiesUIStore(s => s.filterPanelOpen);
  const toggleFilterPanel = useCitiesUIStore(s => s.toggleFilterPanel);
  const draftNumericFilters = useCitiesUIStore(s => s.draftNumericFilters);
  const setDraftNumericFilter = useCitiesUIStore(s => s.setDraftNumericFilter);
  const clearDraftNumericFilter = useCitiesUIStore(s => s.clearDraftNumericFilter);
  const clearAllDraftFilters = useCitiesUIStore(s => s.clearAllDraftFilters);

  // Register as Mapbox control at top-right
  const getCtrl = useCallback(() => {
    const ctrl = new FilterControlImpl();
    // Intercept onAdd to capture the container DOM element
    const origOnAdd = ctrl.onAdd.bind(ctrl);
    ctrl.onAdd = (map: MapboxMap) => {
      const el = origOnAdd(map) as HTMLDivElement;
      // Store for createPortal
      queueMicrotask(() => setContainerEl(el));
      return el;
    };
    // Stable: FilterControlImpl is a class, getState() is store-stable, callback ref is passed to useControl
    return ctrl;
  }, []);

  useControl<FilterControlImpl>(getCtrl, { position: 'top-right' });

  // --- Store ---
  const buildings = useCitiesStore(s => s.buildings);
  const buildingFilters = useCitiesUIStore(s => s.buildingFilters);
  const selectedBuildingId = useCitiesUIStore(s => s.selectedBuildingId);

  const { handleBuildingSelect } = useCitiesInteractions();

  // --- Stable callbacks using getState() to avoid re-renders ---
  const onSetFilter = useCallback((key: string, value: BuildingFilterValue) => {
    useCitiesUIStore.getState().setBuildingFilter(key, value);
    // getState() is stable — no store re-render dependency needed
  }, []);

  // onResetFilters defined but not used in current UI — kept for future reset button
  const onResetFilters = useCallback(() => {
    useCitiesUIStore.getState().clearBuildingFilters();
    clearAllDraftFilters();
  }, [clearAllDraftFilters]);
  void onResetFilters;

  // --- Field definitions (derived from domain types) ---
  const fields = useMemo<BuildingFieldDef[]>(() => {
    const sample = buildings[0];
    return discoverBuildingFields(sample);
  }, [buildings]);

  // --- Initialize default filters on first data (effect, not during render) ---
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

  // --- Filtered count (for badge) ---
  const filteredBuildings = useMemo(
    () => applyBuildingFilters(buildings, buildingFilters),
    [buildings, buildingFilters],
  );

  const activeCount = useMemo(() => countActiveFilters(buildingFilters), [buildingFilters]);

  // --- Compute unique values for categorical + text fields ---
  // Memoized: only recomputes when `buildings` reference changes (i.e. new generation)
  const fieldValues = useMemo<Record<string, string[]>>(() => {
    const result: Record<string, string[]> = {};
    for (const field of fields) {
      const values = new Set<string>();
      for (const b of buildings) {
        const val = getBuildingFieldValue(b, field.key);
        if (val != null && val !== '') values.add(String(val));
      }
      if (field.type === 'categorical') {
        // Merge with predefined options to keep ordering
        const all = new Set<string>();
        for (const opt of field.options ?? []) all.add(opt);
        for (const v of values) all.add(v);
        result[field.key] = Array.from(all);
      } else {
        // text / ip: sort for autocomplete
        result[field.key] = Array.from(values).sort();
      }
    }
    return result;
  }, [fields, buildings]);

  // --- Filter value helpers (stabilized with useCallback to prevent re-render cascades) ---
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

  // --- Stable callbacks for portal props ---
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

  // --- Render portal ---
  if (!containerEl) return null;

  return createPortal(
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
    />,
    containerEl,
  );
}

// ============================================================================
// Panel Sub-component
// ============================================================================

export interface BuildingFilterPanelProps {
  open: boolean;
  onToggle: () => void;
  activeCount: number;
  fields: BuildingFieldDef[];
  fieldValues: Record<string, string[]>;
  buildings: Building[];
  filteredBuildings: Building[];
  filteredCount: number;
  selectedBuildingId: string | null;
  buildingFilters: BuildingFiltersState;
  draftNumericFilters: Record<string, NumericFilterValue>;
  getCategorical: (key: string) => CategoricalFilterValue;
  getNumeric: (key: string) => NumericFilterValue;
  getText: (key: string) => TextFilterValue;
  onSetFilter: (key: string, value: BuildingFilterValue) => void;
  onDraftNumericFilter: (key: string, value: NumericFilterValue) => void;
  onCommitNumericFilter: (key: string, value: NumericFilterValue) => void;
  onReset: () => void;
  onSelectBuilding: (building: Building) => void;
}

export function BuildingFilterPanel({
  open,
  onToggle,
  activeCount,
  fields,
  fieldValues,
  buildings,
  filteredBuildings,
  filteredCount,
  selectedBuildingId,
  buildingFilters,
  draftNumericFilters,
  getCategorical,
  getNumeric,
  getText,
  onSetFilter,
  onDraftNumericFilter,
  onCommitNumericFilter,
  onReset,
  onSelectBuilding,
}: BuildingFilterPanelProps) {
  const resultsContainerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library
  const resultsVirtualizer = useVirtualizer({
    count: filteredBuildings.length,
    getScrollElement: () => resultsContainerRef.current,
    estimateSize: () => 36,
    overscan: 5,
  });

  return (
    <Box className="building-filter-panel">
      {/* Toggle button */}
      <Group gap={4} wrap="nowrap" className="building-filter-header">
        <ActionIcon
          variant={activeCount > 0 ? 'filled' : 'subtle'}
          color={activeCount > 0 ? 'blue' : 'gray'}
          size="sm"
          onClick={onToggle}
          title="Toggle building filters"
          style={{ width: 28, height: 28 }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
          </svg>
        </ActionIcon>
        {activeCount > 0 && (
          <Badge size="xs" circle color="blue">
            {activeCount}
          </Badge>
        )}
      </Group>

      {/* Filter panel (collapsible) */}
      <Collapse expanded={open}>
        <Box className="building-filter-body">
          <Group justify="space-between" mb={6}>
            <Text size="xs" c="dimmed">
              {filteredCount} / {buildings.length} buildings
            </Text>
            {activeCount > 0 && (
              <ActionIcon variant="subtle" size="xs" onClick={onReset} title="Reset all filters">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </ActionIcon>
            )}
          </Group>

          <ScrollArea h={300} offsetScrollbars>
            <Stack gap={8}>
              {fields.length === 0 && (
                <Text size="xs" c="dimmed" ta="center" py={10}>
                  No buildings generated yet.
                </Text>
              )}

              {fields.map(field => (
                <FilterRow
                  key={field.key}
                  field={field}
                  fieldValues={fieldValues[field.key] ?? []}
                  // Categorical
                  catFilter={field.type === 'categorical' ? getCategorical(field.key) : undefined}
                  // Numeric — show draft value during drag if available
                  numFilter={
                    field.type === 'numeric'
                      ? (draftNumericFilters[field.key] ?? getNumeric(field.key))
                      : undefined
                  }
                  // Text/IP
                  txtFilter={
                    field.type === 'text' || field.type === 'ip' ? getText(field.key) : undefined
                  }
                  onToggle={() => {
                    const current = buildingFilters[field.key] as BuildingFilterValue | undefined;
                    if (current) {
                      onSetFilter(field.key, { ...current, enabled: !current.enabled });
                    }
                  }}
                  onChange={(value: BuildingFilterValue) => onSetFilter(field.key, value)}
                  onDraftChange={
                    field.type === 'numeric'
                      ? (value: NumericFilterValue) => onDraftNumericFilter(field.key, value)
                      : undefined
                  }
                  onCommitChange={
                    field.type === 'numeric'
                      ? (value: NumericFilterValue) => onCommitNumericFilter(field.key, value)
                      : undefined
                  }
                />
              ))}
            </Stack>
          </ScrollArea>

          {/* Filtered building results list (virtualized) */}
          {activeCount > 0 && filteredBuildings.length > 0 && (
            <>
              <Text size="xs" c="dimmed" mt={8} mb={4}>
                Results
              </Text>
              <Box ref={resultsContainerRef} style={{ height: 160, overflow: 'auto' }}>
                <Box
                  style={{
                    height: `${resultsVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {resultsVirtualizer.getVirtualItems().map(virtualItem => {
                    const b = filteredBuildings[virtualItem.index];
                    const isSelected = b.id === selectedBuildingId;
                    return (
                      <UnstyledButton
                        key={b.id}
                        onClick={() => onSelectBuilding(b)}
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: `${virtualItem.size}px`,
                          transform: `translateY(${virtualItem.start}px)`,
                          padding: '4px 6px',
                          borderRadius: 4,
                          background: isSelected
                            ? 'rgba(51, 153, 255, 0.18)'
                            : 'rgba(255,255,255,0.04)',
                          border: isSelected
                            ? '1px solid rgba(51,153,255,0.5)'
                            : '1px solid transparent',
                          cursor: 'pointer',
                        }}
                      >
                        <Group gap={6} wrap="nowrap">
                          <Text
                            size="xs"
                            fw={isSelected ? 600 : 400}
                            style={{ flex: 1, minWidth: 0 }}
                            truncate
                          >
                            {b.id}
                          </Text>
                          <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                            {b.height}m
                          </Text>
                        </Group>
                      </UnstyledButton>
                    );
                  })}
                </Box>
              </Box>
            </>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}

// ============================================================================
// Individual Filter Row
// ============================================================================

interface FilterRowProps {
  field: BuildingFieldDef;
  fieldValues: string[];
  catFilter?: CategoricalFilterValue;
  numFilter?: NumericFilterValue;
  txtFilter?: TextFilterValue;
  onToggle: () => void;
  onChange: (value: BuildingFilterValue) => void;
  /** Called on every RangeSlider tick — updates draft only, no deck.gl rebuild */
  onDraftChange?: (value: NumericFilterValue) => void;
  /** Called when slider drag ends — commits to citiesStore */
  onCommitChange?: (value: NumericFilterValue) => void;
}

function FilterRow({
  field,
  fieldValues,
  catFilter,
  numFilter,
  txtFilter,
  onToggle,
  onChange,
  onDraftChange,
  onCommitChange,
}: FilterRowProps) {
  const isActive = catFilter?.enabled || numFilter?.enabled || txtFilter?.enabled;

  return (
    <Box className="filter-row" data-active={isActive || undefined}>
      {/* Field label + toggle */}
      <Group gap={4} mb={2} wrap="nowrap">
        <Checkbox
          size="xs"
          checked={isActive}
          onChange={onToggle}
          label={
            <Text size="xs" fw={500}>
              {field.label}
            </Text>
          }
        />
        {field.themeColorKey && (
          <Text size="xs" c="dimmed">
            🎨
          </Text>
        )}
      </Group>

      {/* Categorical: checkboxes */}
      {field.type === 'categorical' && catFilter && fieldValues.length > 0 && (
        <Box pl={20}>
          {fieldValues.map(opt => (
            <Checkbox
              key={opt}
              size="xs"
              label={
                <Group gap={4} wrap="nowrap">
                  {field.themeColorKey && (
                    <Box
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 2,
                        background: opt,
                        border: '1px solid rgba(255,255,255,0.15)',
                      }}
                    />
                  )}
                  <Text size="xs">{opt}</Text>
                </Group>
              }
              checked={catFilter.values.length === 0 || catFilter.values.includes(opt)}
              indeterminate={catFilter.values.length === 0 && catFilter.enabled}
              disabled={!catFilter.enabled}
              onChange={() => {
                let nextValues: string[];
                if (catFilter.values.length === 0) {
                  // Was "show all" (indeterminate) → first click selects only this value
                  nextValues = [opt];
                } else if (catFilter.values.includes(opt)) {
                  // Deselect: if it was the last selected value, revert to show-all
                  const remaining = catFilter.values.filter(v => v !== opt);
                  nextValues = remaining.length === 0 ? [] : remaining;
                } else {
                  // Add to selection
                  nextValues = [...catFilter.values, opt];
                }
                onChange({ ...catFilter, values: nextValues });
              }}
            />
          ))}
        </Box>
      )}

      {/* Numeric: range slider — onChange updates draft only; onChangeEnd commits */}
      {field.type === 'numeric' && numFilter && (
        <Box pl={20}>
          <RangeSlider
            size="xs"
            min={field.range?.min ?? 0}
            max={field.range?.max ?? 1000}
            step={field.key === 'height' ? 1 : 10}
            value={[numFilter.min, numFilter.max]}
            disabled={!numFilter.enabled}
            onChange={([min, max]) =>
              onDraftChange
                ? onDraftChange({ ...numFilter, min, max })
                : onChange({ ...numFilter, min, max })
            }
            onChangeEnd={([min, max]) =>
              onCommitChange
                ? onCommitChange({ ...numFilter, min, max })
                : onChange({ ...numFilter, min, max })
            }
            label={val => String(val)}
            mb={4}
          />
          <Text size="xs" c="dimmed">
            {numFilter.min} – {numFilter.max}
          </Text>
        </Box>
      )}

      {/* Text / IP: search input with autocomplete */}
      {(field.type === 'text' || field.type === 'ip') && txtFilter && (
        <Box pl={20}>
          <Autocomplete
            size="xs"
            placeholder={field.type === 'ip' ? 'e.g. 10.0.1' : 'Search...'}
            value={txtFilter.value}
            disabled={!txtFilter.enabled}
            data={fieldValues}
            limit={20}
            error={
              field.type === 'text' &&
              txtFilter.enabled &&
              txtFilter.value !== '' &&
              fieldValues.length > 0 &&
              !fieldValues.some(v => v.toLowerCase() === txtFilter.value.toLowerCase())
                ? 'No match'
                : false
            }
            onChange={value => onChange({ ...txtFilter, value })}
            rightSection={
              txtFilter.value && txtFilter.enabled ? (
                <CloseButton
                  size="xs"
                  variant="transparent"
                  onClick={() => onChange({ ...txtFilter, value: '' })}
                />
              ) : undefined
            }
          />
        </Box>
      )}
    </Box>
  );
}

// ============================================================================
// Helpers
// ============================================================================

function getBuildingFieldValue(building: Building, key: string): unknown {
  const parts = key.split('.');
  let value: unknown = building;
  for (const part of parts) {
    if (value == null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}
