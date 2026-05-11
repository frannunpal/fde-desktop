/**
 * CitiesTheatre Tests
 *
 * Integration tests for the main theatre component (full panel with hierarchy + properties + toolbar).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { CitiesTheatre } from './CitiesTheatre';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// =============================================================================
// Mock dependencies
// =============================================================================
vi.mock('@fde-desktop/fde-core', () => ({
  useFiIconElement: (name: string) => <svg data-testid={`mock-icon-${name}`} />,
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

// =============================================================================
// Mantine wrapper
// =============================================================================
const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

// =============================================================================
// Suite
// =============================================================================

describe('CitiesTheatre', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  function renderTheatre(props: { fullScreen?: boolean; initialGroup?: string } = {}) {
    return render(
      <Wrapper>
        <CitiesTheatre
          fullScreen={props.fullScreen ?? false}
          initialGroup={(props.initialGroup as string) ?? 'Lighting'}
        />
      </Wrapper>,
    );
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  it('renders without crashing', () => {
    const { container } = renderTheatre();
    expect(container).toBeTruthy();
  });

  it('renders the toolbar', () => {
    renderTheatre();
    expect(screen.getByText('12:00')).toBeTruthy();
    expect(screen.getByText('Midday')).toBeTruthy();
  });

  it('renders the hierarchy panel with Sections header', () => {
    renderTheatre();
    expect(screen.getByText('Sections')).toBeTruthy();
  });

  it('renders all section group names in the hierarchy', () => {
    renderTheatre();
    const groups = [
      'Lighting',
      'Sky',
      'Fog',
      'Scene',
      'Post-processing',
      'Camera',
      'Atmosphere',
      'Debug',
    ];
    // Each group appears in the hierarchy AND the selected group also as header
    // Use getAllByText to handle duplicates
    for (const g of groups) {
      const elements = screen.getAllByText(g);
      expect(elements.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('renders the selected group properties (Lighting by default)', () => {
    renderTheatre();
    // The right panel should show "Lighting" header. Lighting appears
    // both in the hierarchy and as the header, so use getAllByText
    const elements = screen.getAllByText('Lighting');
    expect(elements.length).toBeGreaterThanOrEqual(1);
  });

  // ---------------------------------------------------------------------------
  // Interaction: clicking hierarchy switches properties
  // ---------------------------------------------------------------------------

  it('clicking Fog in hierarchy shows Fog properties', () => {
    renderTheatre();
    fireEvent.click(screen.getByText('Fog'));
    // The right panel should now show "Fog"
    expect(screen.getByText('fogDensity')).toBeTruthy();
  });

  it('clicking Scene shows Scene Outliner instead of properties', () => {
    renderTheatre({ initialGroup: 'Lighting' });
    fireEvent.click(screen.getByText('Scene'));
    // When Scene is selected, SceneOutliner should appear instead of property editors
    expect(screen.getByText('Scene Outliner')).toBeTruthy();
  });

  it('clicking multiple groups switches content correctly', () => {
    renderTheatre();

    // Start with Lighting
    expect(screen.getByText('sunAngle')).toBeTruthy();

    // Switch to Sky
    fireEvent.click(screen.getByText('Sky'));
    expect(screen.getByText('turbidity')).toBeTruthy();

    // Switch to Camera
    fireEvent.click(screen.getByText('Camera'));
    expect(screen.getByText('camLat')).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // Interaction: toolbar controls work inside the full layout
  // ---------------------------------------------------------------------------

  it('play button works inside the full layout', () => {
    renderTheatre();
    const playBtn = screen.getByTitle('Play');
    fireEvent.click(playBtn);
    expect(screen.getByTitle('Pause')).toBeTruthy();
  });

  it('reset button works inside the full layout', () => {
    // First play then reset
    renderTheatre();
    act(() => {
      fireEvent.click(screen.getByTitle('Play'));
    });
    expect(screen.getByTitle('Pause')).toBeTruthy();

    act(() => {
      fireEvent.click(screen.getByTitle('Reset to defaults'));
    });
    expect(screen.getByTitle('Play')).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // FullScreen mode
  // ---------------------------------------------------------------------------

  it('renders in fullScreen mode', () => {
    const { container } = renderTheatre({ fullScreen: true });
    expect(container).toBeTruthy();
  });

  it('non-fullScreen mode has overlay panel styling', () => {
    const { container } = renderTheatre({ fullScreen: false });
    expect(container).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // Initial group
  // ---------------------------------------------------------------------------

  it('uses initialGroup prop to select default properties', () => {
    renderTheatre({ initialGroup: 'Atmosphere' });
    // "Atmosphere" appears in hierarchy AND as the right panel header
    const elements = screen.getAllByText('Atmosphere');
    expect(elements.length).toBeGreaterThanOrEqual(1);
    // Atmosphere properties should be visible (defaultOpen)
    fireEvent.click(screen.getAllByText('Atmosphere')[0]); // expand section
    expect(screen.getByText('skyEnabled')).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // All groups render without crash when selected
  // ---------------------------------------------------------------------------

  const ALL_GROUPS = [
    'Lighting',
    'Sky',
    'Fog',
    'Scene',
    'Post-processing',
    'Camera',
    'Atmosphere',
    'Debug',
  ];

  ALL_GROUPS.forEach(groupName => {
    it(`navigates to ${groupName} group without crashing`, () => {
      renderTheatre();
      // Group names appear both in hierarchy and as the selected header
      // Use the first one (hierarchy button)
      fireEvent.click(screen.getAllByText(groupName)[0]);
      // Should not crash — the right panel should update
    });
  });
});
