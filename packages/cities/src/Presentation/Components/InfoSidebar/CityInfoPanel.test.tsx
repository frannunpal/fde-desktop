/**
 * CityInfoPanel Tests
 *
 * Tests for:
 * - hideDayNightControls prop (hide/show DayNightControls in 3D mode)
 * - onNavigateToScene callback prop
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';

// ─── Mock child components ─────────────────────────────────────────────────────

vi.mock('./DayNightControls', () => ({
  DayNightControls: () => <div data-testid="day-night-controls" />,
}));

vi.mock('./SunControls', () => ({
  SunControls: () => <div data-testid="sun-controls" />,
}));

vi.mock('./BuildingInfo', () => ({
  BuildingInfo: () => <div data-testid="building-info" />,
}));

vi.mock('./GenerationControls', () => ({
  GenerationControls: () => <div data-testid="generation-controls" />,
}));

vi.mock('./NeighborhoodList', () => ({
  NeighborhoodList: () => <div data-testid="neighborhood-list" />,
}));

vi.mock('./LocationControls', () => ({
  LocationControls: () => <div data-testid="location-controls" />,
}));

// ─── Mock stores ─────────────────────────────────────────────────────────────

const mockBuildings: unknown[] = [];
const mockMapData = {
  roads: { main: [], major: [], minor: [] },
  coastline: [],
  seaPolygon: [],
  riverPolygon: [],
  parks: [],
  neighborhoods: [],
  landPolygon: [],
};

let mockStoreState = {
  buildings: mockBuildings,
  mapData: mockMapData,
  hoveredBuildingId: null,
  seed: 'test-city',
  viewMode: '3d' as string,
};

vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: (selector: (s: typeof mockStoreState) => unknown) =>
    selector(mockStoreState),
}));

vi.mock('../../../Infrastructure/Stores/citiesFilterStore', () => ({
  useCitiesFilterStore: (selector: (s: { selectedBuildingId: string | null }) => unknown) =>
    selector({ selectedBuildingId: null }),
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

import { CityInfoPanel } from './CityInfoPanel';

const renderWithMantine = (ui: React.ReactNode) =>
  render(<MantineProvider>{ui}</MantineProvider>);

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('CityInfoPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStoreState = {
      buildings: mockBuildings,
      mapData: mockMapData,
      hoveredBuildingId: null,
      seed: 'test-city',
      viewMode: '3d',
    };
  });

  it('renders city seed and basic info', () => {
    renderWithMantine(<CityInfoPanel />);
    expect(screen.getByText(/City: test-city/)).toBeTruthy();
    expect(screen.getByText('3D')).toBeTruthy();
  });

  it('renders DayNightControls when hideDayNightControls=false (default)', () => {
    renderWithMantine(<CityInfoPanel hideDayNightControls={false} />);
    expect(screen.getByTestId('day-night-controls')).toBeTruthy();
  });

  it('does not render DayNightControls when hideDayNightControls=true', () => {
    renderWithMantine(<CityInfoPanel hideDayNightControls />);
    expect(screen.queryByTestId('day-night-controls')).toBeNull();
  });

  it('does not render DayNightControls in 2D mode regardless of prop', () => {
    mockStoreState.viewMode = '2d';
    renderWithMantine(<CityInfoPanel />);
    // In 2D mode, SunControls is shown instead
    expect(screen.queryByTestId('day-night-controls')).toBeNull();
    expect(screen.getByTestId('sun-controls')).toBeTruthy();
  });

  it('accepts onNavigateToScene callback without error', () => {
    const onNavigateToScene = vi.fn();
    renderWithMantine(
      <CityInfoPanel onNavigateToScene={onNavigateToScene} />,
    );
    // Component renders without crashing when callback is provided
    expect(screen.getByText(/City: test-city/)).toBeTruthy();
  });
});
