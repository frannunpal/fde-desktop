/**
 * BuildingTooltipControl — Mapbox control for showing selected building info
 *
 * Positioned at 'bottom-left' via useControl + createPortal (same pattern
 * as BuildingFilterControl). Shows ALL building fields dynamically using
 * the same field registry as the filter panel — adding a new field to
 * BuildingAttributes automatically appears in the tooltip.
 */

import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useControl } from 'react-map-gl/mapbox';
import { Box, Group, Stack, Text } from '@mantine/core';
import type { IControl, Map as MapboxMap, ControlPosition } from 'mapbox-gl';

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { discoverBuildingFields } from '../../../Infrastructure/Adapters/buildingFieldRegistry';
import type { BuildingFieldDef } from '../../../Infrastructure/Adapters/buildingFieldRegistry';
import type { Building } from '../../../Domain/Entities';

// ============================================================================
// IControl implementation
// ============================================================================

class TooltipControlImpl implements IControl {
  _container: HTMLDivElement | null = null;

  onAdd(_map: MapboxMap): HTMLElement {
    const div = document.createElement('div');
    div.className = 'mapboxgl-ctrl building-tooltip-ctrl';
    this._container = div;
    return div;
  }

  onRemove(): void {
    this._container?.parentNode?.removeChild(this._container);
    this._container = null;
  }

  getDefaultPosition(): ControlPosition {
    return 'bottom-left';
  }
}

// ============================================================================
// Helpers
// ============================================================================

/** Extract a value from a Building by dot-path key */
function getBuildingValue(building: Building, key: string): unknown {
  const parts = key.split('.');
  let value: unknown = building;
  for (const part of parts) {
    if (value == null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/** Format a value for display */
function formatValue(val: unknown): string {
  if (val == null || val === '') return '—';
  return String(val);
}

/** Map field type to emoji prefix */
function fieldIcon(type: BuildingFieldDef['type']): string {
  switch (type) {
    case 'categorical':
      return '🏷️';
    case 'numeric':
      return '🔢';
    case 'text':
      return '📝';
    case 'ip':
      return '🌐';
  }
}

// ============================================================================
// Tooltip Control Component
// ============================================================================

export function BuildingTooltipControl() {
  const [containerEl, setContainerEl] = useState<HTMLDivElement | null>(null);

  // Register as Mapbox control at bottom-left
  const getCtrl = useCallback(() => {
    const ctrl = new TooltipControlImpl();
    const origOnAdd = ctrl.onAdd.bind(ctrl);
    ctrl.onAdd = (map: MapboxMap) => {
      const el = origOnAdd(map) as HTMLDivElement;
      queueMicrotask(() => setContainerEl(el));
      return el;
    };
    return ctrl;
  }, []);

  useControl<TooltipControlImpl>(getCtrl, { position: 'bottom-left' });

  // --- Store ---
  const selectedId = useCitiesFilterStore(s => s.selectedBuildingId);
  const buildings = useCitiesStore(s => s.buildings);

  // Find the selected building
  const building = useMemo(
    () => buildings.find(b => b.id === selectedId) ?? null,
    [buildings, selectedId],
  );

  // Field definitions (same registry as filter panel)
  const fields = useMemo<BuildingFieldDef[]>(() => {
    const sample = buildings[0];
    return discoverBuildingFields(sample);
  }, [buildings]);

  if (!containerEl) return null;

  return createPortal(
    <Box className="building-tooltip">
      {building ? (
        <Stack gap={2}>
          {/* Building ID header */}
          <Text size="xs" fw={700} mb={1}>
            🏠 {building.id}
          </Text>

          {/* All fields from registry */}
          {fields.map(field => {
            const val = getBuildingValue(building, field.key);
            return (
              <Group key={field.key} gap={4} wrap="nowrap">
                <Text size="xs" c="dimmed" style={{ minWidth: 80 }}>
                  {fieldIcon(field.type)} {field.label}:
                </Text>
                <Text size="xs">
                  {field.type === 'numeric' && typeof val === 'number'
                    ? val.toFixed(field.key === 'height' ? 1 : 0)
                    : formatValue(val)}
                </Text>
              </Group>
            );
          })}
        </Stack>
      ) : (
        <Text size="xs" c="dimmed" fs="italic">
          Click a building to inspect
        </Text>
      )}
    </Box>,
    containerEl,
  );
}
