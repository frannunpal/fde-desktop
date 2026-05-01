/**
 * InfoSidebar - Sidebar showing city statistics and building info
 *
 * Uses Mantine ScrollArea and Stack patterns.
 *
 * @see ACTION_PLAN.md - Fase 9
 * @see packages/core/src/components/Apps/FilesApp for layout pattern
 */

import { type FC, useMemo, useState } from 'react';
import {
  ScrollArea,
  Stack,
  Text,
  Badge,
  Group,
  Divider,
  Collapse,
  ActionIcon,
  Box,
} from '@mantine/core';
import { FaChevronDown, FaChevronRight, FaMap, FaBuilding, FaUsers, FaCity } from 'react-icons/fa';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { BuildingInfo } from './BuildingInfo';
import { DebugControls } from './DebugControls';
import { GenerationControls } from './GenerationControls';
import { GenerationHistory } from './GenerationHistory';
import { NeighborhoodList } from './NeighborhoodList';
import { SunControls } from './SunControls';
import { LocationControls } from './LocationControls';
import { EnvironmentControls } from './EnvironmentControls';
import { DayNightControls } from './DayNightControls';
import { useShallow } from 'zustand/react/shallow';

// ============================================================================
// Helpers
// ============================================================================

/**
 * Calculate total length of a polygon or line
 */
function calculateLength(points: { x: number; y: number }[] | undefined): number {
  if (!points || points.length < 2) return 0;
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    length += Math.sqrt(dx * dx + dy * dy);
  }
  return Math.round(length);
}

/**
 * Calculate polygon area using shoelace formula
 */
function calculateArea(points: { x: number; y: number }[] | undefined): number {
  if (!points || points.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area / 2);
}

// ============================================================================
// Collapsible Section Component
// ============================================================================

interface CollapsibleSectionProps {
  title: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const CollapsibleSection: FC<CollapsibleSectionProps> = ({
  title,
  icon,
  defaultOpen = false,
  children,
}) => {
  const [opened, setOpened] = useState(defaultOpen);

  return (
    <Box>
      <Group gap="xs" onClick={() => setOpened(!opened)} style={{ cursor: 'pointer' }}>
        <ActionIcon variant="subtle" size="xs">
          {opened ? <FaChevronDown /> : <FaChevronRight />}
        </ActionIcon>
        {icon}
        <Text size="sm" fw={500}>
          {title}
        </Text>
      </Group>
      <Collapse expanded={opened}>
        <Box pl="lg" pt="xs">
          {children}
        </Box>
      </Collapse>
    </Box>
  );
};

// ============================================================================
// Component
// ============================================================================

/**
 * Sidebar with city statistics and selected building info.
 */
export const InfoSidebar: FC = () => {
  // Memoized store selector to prevent unnecessary re-renders
  const { buildings, mapData, selectedBuildingId, hoveredBuildingId, seed, viewMode } =
    useCitiesStore(
      useShallow(s => ({
        buildings: s.buildings,
        mapData: s.mapData,
        selectedBuildingId: s.selectedBuildingId,
        hoveredBuildingId: s.hoveredBuildingId,
        seed: s.seed,
        viewMode: s.viewMode,
      })),
    );

  const selectedBuilding = buildings.find(b => b.id === selectedBuildingId);
  const hoveredBuilding = buildings.find(b => b.id === hoveredBuildingId);

  // Calculate building statistics
  const buildingStats = useMemo(() => {
    if (buildings.length === 0) return null;

    const totalBuildings = buildings.length;
    const totalResidents = buildings.reduce((sum, b) => sum + b.attributes.residents, 0);
    const avgHeight = Math.round(buildings.reduce((sum, b) => sum + b.height, 0) / totalBuildings);

    // Roof type distribution
    const roofTypes = buildings.reduce(
      (acc, b) => {
        acc[b.roofType] = (acc[b.roofType] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Security level distribution
    const securityLevels = buildings.reduce(
      (acc, b) => {
        acc[b.attributes.securityLevel] = (acc[b.attributes.securityLevel] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Neighborhoods
    const neighborhoods = buildings.reduce(
      (acc, b) => {
        acc[b.attributes.neighborhoodId] = (acc[b.attributes.neighborhoodId] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      totalBuildings,
      totalResidents,
      avgHeight,
      roofTypes,
      securityLevels,
      neighborhoodCount: Object.keys(neighborhoods).length,
      neighborhoods,
    };
  }, [buildings]);

  // Calculate map statistics
  const mapStats = useMemo(() => {
    if (!mapData) return null;

    const mainRoads = mapData.roads.main.length;
    const majorRoads = mapData.roads.major.length;
    const minorRoads = mapData.roads.minor.length;
    const totalRoadSegments = mainRoads + majorRoads + minorRoads;

    const coastlineLength = calculateLength(mapData.coastline);
    const seaArea = calculateArea(mapData.seaPolygon);
    const riverLength = calculateLength(mapData.riverPolygon);
    const parkCount = mapData.parks.length;
    const parkArea = mapData.parks.reduce((sum, park) => sum + calculateArea(park), 0);

    return {
      mainRoads,
      majorRoads,
      minorRoads,
      totalRoadSegments,
      coastlineLength,
      seaArea: Math.round(seaArea),
      riverLength,
      parkCount,
      parkArea: Math.round(parkArea),
    };
  }, [mapData]);

  return (
    <ScrollArea w={280} h="100%">
      <Stack p="md" gap="md">
        {/* Generation Info */}
        <Text size="lg" fw={500}>
          City: {seed}
        </Text>

        <Group gap="xs">
          <Badge variant="light" color="grape" size="sm">
            {viewMode.toUpperCase()}
          </Badge>
          {mapData && (
            <Badge variant="light" color="green" size="sm">
              Generated
            </Badge>
          )}
        </Group>

        <Divider />

        {/* Debug Controls - only visible in debug mode */}
        {viewMode === 'debug' && mapData && <DebugControls />}

        {/* Generation Controls - always visible */}
        <CollapsibleSection title="Generation Params" icon={<FaMap size={14} />}>
          <GenerationControls />
        </CollapsibleSection>

        {/* Generation History */}
        <GenerationHistory />

 {/* Sun & Shadows */}
 <SunControls />

 {/* Day/Night Cycle */}
 <DayNightControls />

 {/* HDR Environment — only in 3D view */}
        {viewMode === '3d' && <EnvironmentControls />}

        <Divider />

        {/* Location (if generated) */}
        {mapData && <LocationControls />}

        <Divider />

        {/* Map Statistics */}
        {mapStats && (
          <CollapsibleSection title="Map" icon={<FaMap size={14} />} defaultOpen>
            <Stack gap={4}>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Main Roads:
                </Text>
                <Text size="xs">{mapStats.mainRoads}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Major Roads:
                </Text>
                <Text size="xs">{mapStats.majorRoads}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Minor Roads:
                </Text>
                <Text size="xs">{mapStats.minorRoads}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Total Segments:
                </Text>
                <Text size="xs">{mapStats.totalRoadSegments}</Text>
              </Group>
              <Divider my={4} />
              {mapStats.coastlineLength > 0 && (
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    Coastline:
                  </Text>
                  <Text size="xs">{mapStats.coastlineLength} units</Text>
                </Group>
              )}
              {mapStats.seaArea > 0 && (
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    Sea Area:
                  </Text>
                  <Text size="xs">{mapStats.seaArea.toLocaleString()} units²</Text>
                </Group>
              )}
              {mapStats.riverLength > 0 && (
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    River:
                  </Text>
                  <Text size="xs">{mapStats.riverLength} units</Text>
                </Group>
              )}
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Parks:
                </Text>
                <Text size="xs">
                  {mapStats.parkCount} ({mapStats.parkArea.toLocaleString()} units²)
                </Text>
              </Group>
            </Stack>
          </CollapsibleSection>
        )}

        <Divider />

        {/* Building Statistics */}
        {buildingStats && (
          <CollapsibleSection title="Buildings" icon={<FaBuilding size={14} />} defaultOpen>
            <Stack gap={4}>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Total:
                </Text>
                <Text size="xs">{buildingStats.totalBuildings}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Avg Height:
                </Text>
                <Text size="xs">{buildingStats.avgHeight}m</Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Neighborhoods:
                </Text>
                <Text size="xs">{buildingStats.neighborhoodCount}</Text>
              </Group>

              <Divider my={4} />

              {/* Roof Types */}
              <Text size="xs" fw={500}>
                Roof Types
              </Text>
              {Object.entries(buildingStats.roofTypes).map(([type, count]) => (
                <Group key={type} justify="space-between" pl="xs">
                  <Text size="xs" c="dimmed">
                    {type}:
                  </Text>
                  <Text size="xs">{count}</Text>
                </Group>
              ))}

              <Divider my={4} />

              {/* Security Levels */}
              <Text size="xs" fw={500}>
                Security Levels
              </Text>
              {Object.entries(buildingStats.securityLevels).map(([level, count]) => (
                <Group key={level} justify="space-between" pl="xs">
                  <Text size="xs" c="dimmed">
                    {level}:
                  </Text>
                  <Text size="xs">{count}</Text>
                </Group>
              ))}
            </Stack>
          </CollapsibleSection>
        )}

        {/* Neighborhoods List */}
        {buildingStats && buildingStats.neighborhoodCount > 0 && (
          <CollapsibleSection title="Neighborhoods" icon={<FaCity size={14} />}>
            <NeighborhoodList />
          </CollapsibleSection>
        )}

        <Divider />

        {/* Population */}
        {buildingStats && (
          <CollapsibleSection title="Population" icon={<FaUsers size={14} />}>
            <Stack gap={4}>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Total Residents:
                </Text>
                <Text size="xs">{buildingStats.totalResidents.toLocaleString()}</Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Avg per Building:
                </Text>
                <Text size="xs">
                  {Math.round(buildingStats.totalResidents / buildingStats.totalBuildings)}
                </Text>
              </Group>
              <Group justify="space-between">
                <Text size="xs" c="dimmed">
                  Neighborhoods:
                </Text>
                <Text size="xs">{buildingStats.neighborhoodCount}</Text>
              </Group>
            </Stack>
          </CollapsibleSection>
        )}

        <Divider />

        {/* Selected Building */}
        {selectedBuilding ? (
          <>
            <Text size="sm" fw={500}>
              Selected: {selectedBuilding.id}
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
                {hoveredBuilding.height + ' '} meters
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
