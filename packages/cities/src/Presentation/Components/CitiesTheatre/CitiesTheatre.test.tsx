/**
 * CitiesTheatre Tests
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { CitiesTheatre } from './CitiesTheatre';
import { SettingsPanel } from './SettingsPanel';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

vi.mock('@fde-desktop/fde-core', () => ({
  useFiIconElement: (name: string) => <svg data-testid={`mock-icon-${name}`} />,
  isDev: () => false,
  useSkin: () => ({ colors: { window: '#44475a' } }),
}));

vi.mock('../../../Application/Services/DayNightCycleService', () => ({
  PHASE_INFO: {
    night: { label: 'Night', isDay: false },
    'blue-hour': { label: 'Blue Hour', isDay: false },
    'golden-hour': { label: 'Golden Hour', isDay: true },
    morning: { label: 'Morning', isDay: true },
    midday: { label: 'Midday', isDay: true },
    afternoon: { label: 'Afternoon', isDay: true },
    dusk: { label: 'Dusk', isDay: false },
  },
}));

const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

describe('CitiesTheatre', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
    // Set viewMode to '2d' so tests exercise the SceneOutliner (deck.gl) path
    useCitiesStore.getState().setViewMode('2d');
  });

  it('renders without crashing', () => {
    const { container } = render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    expect(container).toBeTruthy();
  });

  it('renders toolbar', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    // Default timeOfDay is 9.5 → formatted as "09:30"
    expect(screen.getByText('09:30')).toBeTruthy();
  });

  it('renders Scene Outliner', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    expect(screen.getByText('Scene Outliner')).toBeTruthy();
  });

  it('shows empty state initially', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    expect(screen.getByText(/Select a node/)).toBeTruthy();
  });

  it('clicking a node shows properties', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    act(() => {
      fireEvent.click(screen.getByText('Terrain'));
    });
    expect(screen.getByText('Exaggeration')).toBeTruthy();
    expect(screen.queryByText(/Select a node/)).toBeNull();
  });

  it('play toggle works', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    fireEvent.click(screen.getByTitle('Play'));
    expect(screen.getByTitle('Pause')).toBeTruthy();
  });

  it('reset works', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    act(() => {
      fireEvent.click(screen.getByTitle('Play'));
    });
    act(() => {
      fireEvent.click(screen.getByTitle('cities:theatre.resetDefaults'));
    });
    expect(screen.getByTitle('Play')).toBeTruthy();
  });

  it('fullScreen renders', () => {
    const { container } = render(
      <Wrapper>
        <CitiesTheatre fullScreen />
      </Wrapper>,
    );
    expect(container).toBeTruthy();
  });

  it('renders Scene and City tabs in the right panel', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    expect(screen.getByRole('tab', { name: 'Scene' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'City' })).toBeTruthy();
  });

  it('City tab shows city info content when clicked', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'City' }));
    });
    expect(screen.getByText(/City:/)).toBeTruthy();
  });

  it('clicking Scene tab after City tab switches back to Scene tab', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    // Start on Scene tab (default) — empty state visible
    expect(screen.getByText(/Select a node/)).toBeTruthy();

    // Switch to City tab
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'City' }));
    });
    expect(screen.getByText(/City:/)).toBeTruthy();

    // Switch back to Scene tab
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Scene' }));
    });
    // Scene content should be visible
    expect(screen.getByText(/Select a node/)).toBeTruthy();
    // City tab panel is still in DOM (Mantine), but Scene is now the active tab
    expect(screen.getByRole('tab', { name: 'Scene' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'City' })).toHaveAttribute('aria-selected', 'false');
  });

  it('activeTab is controlled — City tab is rendered after direct state change', () => {
    // Verify controlled behavior: clicking tabs properly updates aria-selected
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );

    // Click City tab
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'City' }));
    });
    expect(screen.getByText(/City:/)).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'City' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Scene' })).toHaveAttribute('aria-selected', 'false');
  });

  it('Settings tool replaces tab view with SettingsPanel', () => {
    render(
      <Wrapper>
        <CitiesTheatre />
      </Wrapper>,
    );
    // Find the Settings button in the SceneOutliner (UnstyledButton with text "Settings")
    const settingsButtons = screen.getAllByText('Settings');
    act(() => {
      // Click the first "Settings" text (the tool button in SceneOutliner)
      fireEvent.click(settingsButtons[0]);
    });
    // SettingsPanel should now be visible (has "Save Configuration" text)
    expect(screen.getByText('Save Configuration')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Scene' })).toBeNull();
  });
});

// ─── SettingsPanel isolated test ─────────────────────────────────────────

describe('SettingsPanel integration', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  it('renders Debug and Calendar sections', () => {
    render(
      <Wrapper>
        <SettingsPanel />
      </Wrapper>,
    );
    expect(screen.getByText('Settings')).toBeTruthy();
    expect(screen.getByText('About Cities')).toBeTruthy();
    expect(screen.getByText('Save Configuration')).toBeTruthy();
    expect(screen.getByText('Load Configuration')).toBeTruthy();
  });
});
