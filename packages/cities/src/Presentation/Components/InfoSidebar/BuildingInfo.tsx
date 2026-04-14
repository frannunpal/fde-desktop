/**
 * BuildingInfo - Display building attributes
 *
 * Shows all attributes for a selected building.
 */

import { type FC } from 'react';
import { Stack, Text, Badge, Group } from '@mantine/core';
import type { Building } from '../../../Domain/Entities';

// ============================================================================
// Props
// ============================================================================

export interface BuildingInfoProps {
  /** Building to display */
  building: Building;
  /** Compact mode for tooltips */
  compact?: boolean;
}

// ============================================================================
// Helper
// ============================================================================

function formatKey(key: string): string {
  // Convert camelCase to Title Case
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}

// ============================================================================
// Component
// ============================================================================

/**
 * Display building information including attributes.
 */
export const BuildingInfo: FC<BuildingInfoProps> = ({ building, compact }) => {
  const { height, roofType, attributes } = building;

  if (compact) {
    return (
      <Group>
        <Badge size="sm">{height}m</Badge>
        <Badge size="sm" variant="outline">
          {roofType}
        </Badge>
      </Group>
    );
  }

  return (
    <Stack gap="xs">
      {/* Geometry info */}
      <Group>
        <Text size="sm" c="dimmed">
          Height:
        </Text>
        <Badge>{height + ' '} m</Badge>
      </Group>

      <Group>
        <Text size="sm" c="dimmed">
          Roof:
        </Text>
        <Badge variant="outline">{roofType}</Badge>
      </Group>

      {/* Attributes */}
      <Text size="sm" fw={500} mt="xs">
        Attributes
      </Text>

      <Stack gap={4}>
        {Object.entries(attributes).map(([key, value]) => (
          <Group key={key} justify="space-between">
            <Text size="xs" c="dimmed">
              {formatKey(key)}:
            </Text>
            <Text size="xs">{String(value)}</Text>
          </Group>
        ))}
      </Stack>
    </Stack>
  );
};
