/**
 * InfoSidebar - Sidebar showing city statistics and building info
 *
 * Uses Mantine ScrollArea and Stack patterns.
 *
 * @see ACTION_PLAN.md - Fase 9
 * @see packages/core/src/components/Apps/FilesApp for layout pattern
 */

import { type FC } from 'react';
import { ScrollArea, Stack, Text, Badge, Group, Divider } from '@mantine/core';
import { useCitiesStore } from '../../../infrastructure/stores/citiesStore';
import { BuildingInfo } from './BuildingInfo';

// ============================================================================
// Component
// ============================================================================

/**
 * Sidebar with city statistics and selected building info.
 */
export const InfoSidebar: FC = () => {
  const buildings = useCitiesStore(s => s.buildings);
  const selectedBuildingId = useCitiesStore(s => s.selectedBuildingId);
  const hoveredBuildingId = useCitiesStore(s => s.hoveredBuildingId);
  const seed = useCitiesStore(s => s.seed);
  const viewMode = useCitiesStore(s => s.viewMode);

  const selectedBuilding = buildings.find(b => b.id === selectedBuildingId);
  const hoveredBuilding = buildings.find(b => b.id === hoveredBuildingId);

  // Calculate statistics
  const totalBuildings = buildings.length;
  const totalResidents = buildings.reduce((sum, b) => sum + b.attributes.residents, 0);
  const avgHeight =
    totalBuildings > 0
      ? Math.round(buildings.reduce((sum, b) => sum + b.height, 0) / totalBuildings)
      : 0;

  return (
    <ScrollArea w={280} h="100%">
      <Stack p="md" gap="md">
        {/* City Statistics */}
        <Text size="lg" fw={500}>
          City Statistics
        </Text>

        <Group>
          <Badge variant="light" color="blue">
            Seed: {seed}
          </Badge>
          <Badge variant="light" color="grape">
            View: {viewMode.toUpperCase()}
          </Badge>
        </Group>

        <Group>
          <Badge variant="light" color="green">
            Buildings: {totalBuildings}
          </Badge>
          <Badge variant="light" color="orange">
            Residents: {totalResidents.toLocaleString()}
          </Badge>
          <Badge variant="light" color="cyan">
            Avg Height: {avgHeight}m
          </Badge>
        </Group>

        <Divider />

        {/* Selected Building */}
        {selectedBuilding ? (
          <>
            <Text size="sm" fw={500}>
              Selected Building
            </Text>
            <BuildingInfo building={selectedBuilding} />
          </>
        ) : (
          <Text size="sm" c="dimmed">
            Click a building to see details
          </Text>
        )}

        {/* Hovered Building (compact) */}
        {hoveredBuilding && !selectedBuilding && (
          <>
            <Divider />
            <Text size="xs" c="dimmed">
              Hovering: {hoveredBuilding.id}
            </Text>
            <Group>
              <Badge size="sm" variant="outline">
                {hoveredBuilding.height}m
              </Badge>
              <Badge size="sm" variant="outline">
                {hoveredBuilding.roofType}
              </Badge>
            </Group>
          </>
        )}
      </Stack>
    </ScrollArea>
  );
};
