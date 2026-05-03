/**
 * Tests for DayNightControls component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { DayNightControls } from './DayNightControls';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';
import type { AtmosphereParams } from '../../../Shared/Types/scene3d';

vi.mock('../../../Infrastructure/Stores/citiesStore', () => ({
  useCitiesStore: vi.fn(),
}));

vi.mock('../../Hooks/useDayNightCycle', () => ({
  useDayNightCycle: vi.fn(),
}));

const mockAtmosphereParams: AtmosphereParams = {
  phase: 'midday',
  turbidity: 2,
  rayleigh: 1,
  mieCoefficient: 0.005,
  mieDirectionalG: 0.8,
  sunColor: '#ffffff',
  sunIntensity: 1.5,
  skyColor: '#87ceeb',
  groundColor: '#5a4030',
  hemisphereIntensity: 0.35,
  bloomIntensity: 0.2,
  bloomThreshold: 0.9,
  bloomRadius: 0.3,
  vignetteIntensity: 0.2,
  fogColor: '#ffffff',
  fogDensity: 0.0005,
  fogNear: 50,
  fogFar: 800,
  windowEmissiveColor: '#ffffff',
  windowEmissiveIntensity: 0,
  windowLitFraction: 0,
};

const renderWithMantine = (ui: React.ReactNode) =>
  render(<MantineProvider>{ui}</MantineProvider>);

describe('DayNightControls', () => {
  const mockStore = {
    useRealTime: false,
    timeSpeed: 1,
    setUseRealTime: vi.fn(),
    setTimeOfDay: vi.fn(),
    setTimeSpeed: vi.fn(),
  };

  const mockCycle = {
    timeOfDay: 12,
    phase: 'midday' as const,
    atmosphereParams: mockAtmosphereParams,
    sunPosition: [0, 1, 0] as [number, number, number],
    isNight: false,
    isSunBelowHorizon: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useCitiesStore as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (selector: (state: typeof mockStore) => unknown) => selector(mockStore),
    );
    (useDayNightCycle as ReturnType<typeof vi.fn>).mockReturnValue(mockCycle);
  });

  it('renders phase badge', () => {
    renderWithMantine(<DayNightControls />);
    expect(screen.getByText('Mediodía')).toBeTruthy();
  });

  it('renders time formatted as HH:MM', () => {
    renderWithMantine(<DayNightControls />);
    const times = screen.getAllByText('12:00');
    expect(times.length).toBeGreaterThan(0);
  });

  it('renders real-time toggle', () => {
    renderWithMantine(<DayNightControls />);
    expect(screen.getByText('Real-time clock')).toBeTruthy();
    const toggle = screen.getByRole('switch');
    expect((toggle as HTMLInputElement).checked).toBe(false);
  });

  it('renders speed segmented control', () => {
    renderWithMantine(<DayNightControls />);
    expect(screen.getByText('1x')).toBeTruthy();
    expect(screen.getByText('60x')).toBeTruthy();
    expect(screen.getByText('360x')).toBeTruthy();
    expect(screen.getByText('1440x')).toBeTruthy();
  });

  it('shows moon icon when sun is below horizon', () => {
    (useDayNightCycle as ReturnType<typeof vi.fn>).mockReturnValue({
      ...mockCycle,
      phase: 'night',
      isSunBelowHorizon: true,
    });

    renderWithMantine(<DayNightControls />);
    expect(screen.getByText('Noche')).toBeTruthy();
  });
});
