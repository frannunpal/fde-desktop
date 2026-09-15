import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { CityTimeControls } from './CityTimeControls';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

beforeEach(() => {
  useCitiesStore.getState().reset();
});

describe('CityTimeControls', () => {
  it('should render the time controls panel', () => {
    renderWithProviders(<CityTimeControls />);
    expect(screen.getByText(/Mediodía|Mañana|Noche|Tarde/i)).toBeDefined();
  });

  it('should display the current simulated time', () => {
    useCitiesStore.getState().setTimeOfDay(12);
    renderWithProviders(<CityTimeControls />);
    expect(screen.getByText(/12:00/)).toBeDefined();
  });

  it('should display reverse speed options', () => {
    renderWithProviders(<CityTimeControls />);
    expect(screen.getByText('-60x')).toBeDefined();
    expect(screen.getByText('-360x')).toBeDefined();
    expect(screen.getByText('-1440x')).toBeDefined();
  });

  it('should display pause option', () => {
    renderWithProviders(<CityTimeControls />);
    expect(screen.getByText('❚❚')).toBeDefined();
  });

  it('should display forward speed options', () => {
    renderWithProviders(<CityTimeControls />);
    expect(screen.getByText('1x')).toBeDefined();
    expect(screen.getByText('60x')).toBeDefined();
    expect(screen.getByText('360x')).toBeDefined();
    expect(screen.getByText('1440x')).toBeDefined();
  });

  it('should update speed via store', () => {
    renderWithProviders(<CityTimeControls />);
    useCitiesStore.getState().setTimeSpeed(-60);
    expect(useCitiesStore.getState().timeSpeed).toBe(-60);
  });

  it('should render real-time switch', () => {
    renderWithProviders(<CityTimeControls />);
    expect(screen.getByText('Real-time')).toBeDefined();
  });
});
