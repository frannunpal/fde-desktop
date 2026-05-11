/**
 * NeighborhoodList - List of neighborhoods with building counts
 *
 * Groups buildings by neighborhoodId and allows hover highlighting.
 */

import { type FC, useMemo } from 'react';
// No icon imports needed for this component
import { Badge, Group, ScrollArea, Text } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import type { Building } from '../../../Domain/Entities';

/**
 * Get neighborhood statistics from buildings
 */
function getNeighborhoodStats(buildings: Building[]): Map<string, number> {
  const stats = new Map<string, number>();
  for (const building of buildings) {
    const id = building.attributes.neighborhoodId;
    stats.set(id, (stats.get(id) ?? 0) + 1);
  }
  return stats;
}

/**
 * Format neighborhood ID for display
 */
function formatNeighborhoodId(id: string): string {
  // If it's a UUID-like string, show first 8 chars
  if (id.includes('-') && id.length > 12) {
    return id.substring(0, 8).toUpperCase();
  }
  // If it's a simple name, capitalize it
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/**
 * Single neighborhood entry
 */
interface NeighborhoodItemProps {
  neighborhoodId: string;
  buildingCount: number;
  isHighlighted: boolean;
  onHover: (id: string | null) => void;
}

const NeighborhoodItem: FC<NeighborhoodItemProps> = ({
  neighborhoodId,
  buildingCount,
  isHighlighted,
  onHover,
}) => {
  return (
    <Group
      justify="space-between"
      py={4}
      px={8}
      style={{
        borderRadius: 4,
        cursor: 'pointer',
        backgroundColor: isHighlighted ? 'var(--mantine-color-violet-0)' : 'transparent',
        transition: 'background-color 0.1s ease',
      }}
      onMouseEnter={() => onHover(neighborhoodId)}
      onMouseLeave={() => onHover(null)}
    >
      <Text size="sm" fw={isHighlighted ? 600 : 400}>
        {formatNeighborhoodId(neighborhoodId)}
      </Text>
      <Badge size="sm" variant="light" color={isHighlighted ? 'violet' : 'gray'}>
        {buildingCount}
      </Badge>
    </Group>
  );
};

/**
 * NeighborhoodList component
 */
export const NeighborhoodList: FC = () => {
  const buildings = useCitiesStore(s => s.buildings);
  const highlightedNeighborhoodId = useCitiesStore(s => s.highlightedNeighborhoodId);
  const highlightNeighborhood = useCitiesStore(s => s.highlightNeighborhood);

  // Calculate neighborhood stats
  const neighborhoodStats = useMemo(() => {
    return getNeighborhoodStats(buildings);
  }, [buildings]);

  // Sort neighborhoods by building count (descending)
  const sortedNeighborhoods = useMemo(() => {
    const entries = Array.from(neighborhoodStats.entries());
    entries.sort((a, b) => b[1] - a[1]);
    return entries;
  }, [neighborhoodStats]);

  if (buildings.length === 0) {
    return null;
  }

  return (
    <>
      <Group justify="space-between" mb={4}>
        <Text size="sm" c="dimmed">
          {sortedNeighborhoods.length} barrios · {buildings.length} edificios
        </Text>
      </Group>
      <ScrollArea.Autosize mah={200}>
        {sortedNeighborhoods.map(([neighborhoodId, count]) => (
          <NeighborhoodItem
            key={neighborhoodId}
            neighborhoodId={neighborhoodId}
            buildingCount={count}
            isHighlighted={neighborhoodId === highlightedNeighborhoodId}
            onHover={highlightNeighborhood}
          />
        ))}
      </ScrollArea.Autosize>
    </>
  );
};
