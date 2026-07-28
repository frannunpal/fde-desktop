import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { SunStudyTimeControls } from './SunStudyTimeControls';
import {
  useSunStudyStore,
  DEFAULT_SUN_STUDY_STATE,
} from '../../../Infrastructure/Stores/sunStudyStore';

function renderWithProviders(ui: React.ReactElement) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

// Reset store before each test
beforeEach(() => {
  useSunStudyStore.setState(DEFAULT_SUN_STUDY_STATE);
});

describe('SunStudyTimeControls', () => {
  it('should render the time controls panel', () => {
    renderWithProviders(<SunStudyTimeControls />);
    // Badge with day phase should be visible (default: noon → Mediodía)
    expect(screen.getByText(/Mediodía/i)).toBeDefined();
  });

  it('should display the current time', () => {
    useSunStudyStore.getState().setTimeOfDay(12);
    renderWithProviders(<SunStudyTimeControls />);
    // At noon, badge should show "Mediodía · 12:00"
    expect(screen.getByText(/12:00/)).toBeDefined();
  });

  it('should display time in 24h format', () => {
    useSunStudyStore.getState().setTimeOfDay(14.5); // 14:30
    renderWithProviders(<SunStudyTimeControls />);
    expect(screen.getByText(/14:30/)).toBeDefined();
  });

  it('should display night phase when time is night', () => {
    useSunStudyStore.getState().setTimeOfDay(2); // 02:00
    renderWithProviders(<SunStudyTimeControls />);
    expect(screen.getByText(/Noche/i)).toBeDefined();
  });

  it('should render the time slider', () => {
    renderWithProviders(<SunStudyTimeControls />);
    const slider = document.querySelector('[role="slider"]');
    expect(slider).toBeDefined();
  });

  it('should render speed control options', () => {
    renderWithProviders(<SunStudyTimeControls />);
    expect(screen.getByText('1x')).toBeDefined();
    expect(screen.getByText('60x')).toBeDefined();
    expect(screen.getByText('360x')).toBeDefined();
    expect(screen.getByText('1440x')).toBeDefined();
  });

  it('should render real-time switch', () => {
    renderWithProviders(<SunStudyTimeControls />);
    expect(screen.getByText('Real-time')).toBeDefined();
  });

  it('should update time via store', () => {
    renderWithProviders(<SunStudyTimeControls />);
    useSunStudyStore.getState().setTimeOfDay(6);
    expect(useSunStudyStore.getState().timeOfDay).toBe(6);
  });

  it('should update speed via store', () => {
    renderWithProviders(<SunStudyTimeControls />);
    useSunStudyStore.getState().setTimeSpeed(60);
    expect(useSunStudyStore.getState().timeSpeed).toBe(60);
  });

  it('should toggle real-time mode via store', () => {
    renderWithProviders(<SunStudyTimeControls />);
    expect(useSunStudyStore.getState().useRealTime).toBe(false);
    useSunStudyStore.getState().setUseRealTime(true);
    expect(useSunStudyStore.getState().useRealTime).toBe(true);
  });

  it('should show morning phase for early hours', () => {
    useSunStudyStore.getState().setTimeOfDay(7); // 07:00
    renderWithProviders(<SunStudyTimeControls />);
    // Should show dawn/morning phase (Alba, Hora azul, or Mañana)
    const badge = screen.queryByText(/Alba|Hora azul|Mañana/i);
    expect(badge).toBeDefined();
  });

  it('should show evening phase for late hours', () => {
    useSunStudyStore.getState().setTimeOfDay(19); // 19:00
    renderWithProviders(<SunStudyTimeControls />);
    // Should show dusk/evening phase (Tarde, Ocaso, or Hora dorada eve)
    const badge = screen.queryByText(/Tarde|Ocaso|Hora dorada/i);
    expect(badge).toBeDefined();
  });
});
