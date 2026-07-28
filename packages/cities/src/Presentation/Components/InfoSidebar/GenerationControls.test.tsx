/**
 * Tests for GenerationControls component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { GenerationControls } from './GenerationControls';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import {
  DEFAULT_ROADS_CONFIG,
  DEFAULT_COASTLINE_CONFIG,
  DEFAULT_RIVER_CONFIG,
  DEFAULT_PARKS_CONFIG,
  DEFAULT_BUILDINGS_CONFIG,
} from '../../../Infrastructure/Stores/citiesStore';

vi.mock('../../../Infrastructure/Stores/citiesStore', async importOriginal => {
  const actual =
    await importOriginal<typeof import('../../../Infrastructure/Stores/citiesStore')>();
  return {
    ...actual,
    useCitiesStore: vi.fn(),
  };
});

const renderWithMantine = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

describe('GenerationControls', () => {
  const mockStore = {
    seed: 'default-city',
    seedDerivedFromParams: false,
    roadsConfig: DEFAULT_ROADS_CONFIG,
    coastlineConfig: DEFAULT_COASTLINE_CONFIG,
    riverConfig: DEFAULT_RIVER_CONFIG,
    parksConfig: DEFAULT_PARKS_CONFIG,
    buildingsConfig: DEFAULT_BUILDINGS_CONFIG,
    setRoadsConfig: vi.fn(),
    setCoastlineConfig: vi.fn(),
    setRiverConfig: vi.fn(),
    setParksConfig: vi.fn(),
    setBuildingsConfig: vi.fn(),
    resetGenerationParams: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector: (state: typeof mockStore) => unknown) => selector(mockStore),
    );
  });

  it('renders seed badge with current seed value', () => {
    // Arrange & Act
    renderWithMantine(<GenerationControls />);

    // Assert
    expect(screen.getByText('default-city')).toBeTruthy();
  });

  it('shows "Edit params to generate a derived seed." when seed is not derived', () => {
    // Arrange & Act
    renderWithMantine(<GenerationControls />);

    // Assert
    expect(screen.getByText(/Edit params to generate a derived seed/i)).toBeTruthy();
  });

  it('shows derived-seed message when seedDerivedFromParams is true', () => {
    // Arrange
    const derivedStore = {
      ...mockStore,
      seed: 'p-abc123',
      seedDerivedFromParams: true,
    };
    (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector: (state: typeof derivedStore) => unknown) => selector(derivedStore),
    );

    // Act
    renderWithMantine(<GenerationControls />);

    // Assert
    expect(screen.getByText(/Params → seed/i)).toBeTruthy();
  });

  it('renders Water, Roads, Parks, Buildings section headers', () => {
    // Arrange & Act
    renderWithMantine(<GenerationControls />);

    // Assert — CollapsibleSection titles use t() keys in test env
    expect(screen.getByText('cities:generation.water')).toBeTruthy();
    expect(screen.getByText('cities:generation.roads')).toBeTruthy();
    expect(screen.getByText('cities:generation.parks')).toBeTruthy();
    expect(screen.getByText('cities:generation.buildings')).toBeTruthy();
  });

  it('renders Generate button', () => {
    // Arrange & Act
    renderWithMantine(<GenerationControls />);

    // Assert
    expect(screen.getByText('Generate')).toBeTruthy();
  });
});
