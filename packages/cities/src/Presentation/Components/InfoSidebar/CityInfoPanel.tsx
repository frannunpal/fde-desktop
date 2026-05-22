import { type FC, useMemo } from 'react';
import { ScrollArea, Stack, Text, Badge, Group, Divider } from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useCitiesFilterStore } from '../../../Infrastructure/Stores/citiesFilterStore';
import { BuildingInfo } from './BuildingInfo';
import { CollapsibleSection } from '../Shared/CollapsibleSection';
import { GenerationControls } from './GenerationControls';
import { NeighborhoodList } from './NeighborhoodList';
import { SunControls } from './SunControls';
import { DayNightControls } from './DayNightControls';
import { LocationControls } from './LocationControls';
import { useShallow } from 'zustand/react/shallow';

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

interface CityInfoPanelProps {
  /** Hide Day/Night controls when inside a City tab (Theatre/CitiesTheatre) */
  hideDayNightControls?: boolean;
  /** Callback triggered when user selects a scene element to navigate to Scene tab */
  onNavigateToScene?: (nodeName: string) => void;
}

/**
 * City info panel content — width-agnostic, fills its container.
 * Used inside InfoSidebar (2D layout) and CitiesTheatre "City" tab.
 */
export const CityInfoPanel: FC<CityInfoPanelProps> = ({
  hideDayNightControls = false,
  onNavigateToScene: _onNavigateToScene,
}) => {
  const selectedBuildingId = useCitiesFilterStore(s => s.selectedBuildingId);

  const { buildings, mapData, hoveredBuildingId, seed, viewMode } = useCitiesStore(
      useShallow(s => ({
        buildings: s.buildings,
        mapData: s.mapData,
        hoveredBuildingId: s.hoveredBuildingId,
        seed: s.seed,
        viewMode: s.viewMode,
      })),
    );

  const MapIcon = useFiIconElement('FiMap', { size: 16 });
  const HomeIcon = useFiIconElement('FiHome', { size: 16 });
  const UsersIcon = useFiIconElement('FiUsers', { size: 16 });
  const GlobeIcon = useFiIconElement('FiGlobe', { size: 16 });

  const selectedBuilding = buildings.find(b => b.id === selectedBuildingId);
  const hoveredBuilding = buildings.find(b => b.id === hoveredBuildingId);

  const buildingStats = useMemo(() => {
    if (buildings.length === 0) return null;

    const totalBuildings = buildings.length;
    const totalResidents = buildings.reduce((sum, b) => sum + b.attributes.residents, 0);
    const avgHeight = Math.round(buildings.reduce((sum, b) => sum + b.height, 0) / totalBuildings);

    const roofTypes = buildings.reduce(
      (acc, b) => {
        acc[b.roofType] = (acc[b.roofType] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    const securityLevels = buildings.reduce(
      (acc, b) => {
        acc[b.attributes.securityLevel] = (acc[b.attributes.securityLevel] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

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
    <ScrollArea h="100%">
      <Stack p="md" gap="md">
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

        <CollapsibleSection title="Generation Params" icon={MapIcon}>
          <GenerationControls />
        </CollapsibleSection>

        {viewMode === '2d' && <SunControls />}
        {viewMode === '3d' && !hideDayNightControls && <DayNightControls />}

        <Divider />

        {mapData && <LocationControls />}

        <Divider />

        {mapStats && (
          <CollapsibleSection title="Map" icon={MapIcon} defaultOpen>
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

        {buildingStats && (
          <CollapsibleSection title="Buildings" icon={HomeIcon} defaultOpen>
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

        {buildingStats && buildingStats.neighborhoodCount > 0 && (
          <CollapsibleSection title="Neighborhoods" icon={GlobeIcon}>
            <NeighborhoodList />
          </CollapsibleSection>
        )}

        <Divider />

        {buildingStats && (
          <CollapsibleSection title="Population" icon={UsersIcon}>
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
