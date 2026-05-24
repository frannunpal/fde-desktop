/**
 * BuildingTooltipOverlay — Non-Mapbox version of BuildingTooltipControl
 *
 * Shows selected building info in an absolutely positioned div.
 * Same content as the Mapbox version, no IControl dependency.
 */
import { useMemo } from 'react';
import { Box, Group, Stack, Text } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { discoverBuildingFields } from '../../../Infrastructure/Adapters/buildingFieldRegistry';
import type { BuildingFieldDef } from '../../../Infrastructure/Adapters/buildingFieldRegistry';
import type { Building } from '../../../Domain/Entities';

// ============================================================================
// Helpers (copied from BuildingTooltipControl)
// ============================================================================

function getBuildingValue(building: Building, key: string): unknown {
  const parts = key.split('.');
  let value: unknown = building;
  for (const part of parts) {
    if (value == null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function formatValue(val: unknown): string {
  if (val == null || val === '') return '—';
  return String(val);
}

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
// Component
// ============================================================================

export function BuildingTooltipOverlay() {
  const selectedId = useCitiesFilterStore(s => s.selectedBuildingId);
  const buildings = useCitiesStore(s => s.buildings);

  const building = useMemo(
    () => buildings.find(b => b.id === selectedId) ?? null,
    [buildings, selectedId],
  );

  const fields = useMemo<BuildingFieldDef[]>(() => {
    const sample = buildings[0];
    return discoverBuildingFields(sample);
  }, [buildings]);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 8,
        left: 8,
        zIndex: 10,
        pointerEvents: 'none',
        maxWidth: 280,
      }}
    >
      <Box
        className="building-tooltip"
        style={{
          background: 'var(--mantine-color-body)',
          border: '1px solid var(--mantine-color-default-border)',
          borderRadius: 'var(--mantine-radius-sm)',
          padding: '8px 12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        }}
      >
        {building ? (
          <Stack gap={2}>
            <Text size="xs" fw={700} mb={1}>
              🏠 {building.id}
            </Text>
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
      </Box>
    </div>
  );
}
