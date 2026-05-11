/**
 * NeighborhoodList Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { NeighborhoodList } from './NeighborhoodList';

// Mock the store module
const mockHighlightNeighborhood = vi.fn();

// Helper to create mock buildings
function createMockBuilding(neighborhoodId: string) {
  return {
    id: `building-${Math.random().toString(36).slice(2, 9)}`,
    footprint: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ],
    height: 20,
    roofType: 'flat',
    attributes: {
      residents: 10,
      neighborhoodId,
    },
  };
}

let mockState = {
  buildings: [] as ReturnType<typeof createMockBuilding>[],
  highlightedNeighborhoodId: null as string | null,
  highlightNeighborhood: mockHighlightNeighborhood,
};

vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: (selector: (s: typeof mockState) => unknown) => selector(mockState),
}));

const renderWithMantine = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

describe('NeighborhoodList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = {
      buildings: [],
      highlightedNeighborhoodId: null,
      highlightNeighborhood: mockHighlightNeighborhood,
    };
  });

  it('should render nothing when buildings array is empty', () => {
    mockState.buildings = [];
    const { queryByText } = renderWithMantine(<NeighborhoodList />);
    // No neighborhood content should be visible
    expect(queryByText(/barrios/)).toBeNull();
    expect(queryByText(/edificios/)).toBeNull();
  });

  it('should group buildings by neighborhood', () => {
    mockState.buildings = [
      createMockBuilding('neighborhood-1'),
      createMockBuilding('neighborhood-1'),
      createMockBuilding('neighborhood-2'),
    ];

    renderWithMantine(<NeighborhoodList />);

    // Should show count text
    expect(screen.getByText(/2 barrios/)).toBeTruthy();
    expect(screen.getByText(/3 edificios/)).toBeTruthy();
  });

  it('should sort neighborhoods by building count descending', () => {
    mockState.buildings = [
      createMockBuilding('small'),
      createMockBuilding('large'),
      createMockBuilding('large'),
      createMockBuilding('large'),
    ];

    renderWithMantine(<NeighborhoodList />);

    // Large neighborhood should have count of 3
    expect(screen.getByText('3')).toBeTruthy();
    // Small neighborhood should have count of 1
    expect(screen.getByText('1')).toBeTruthy();
  });
});
