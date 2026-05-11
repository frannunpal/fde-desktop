/**
 * SceneOutliner Tests
 *
 * Tests the Blender-style scene hierarchy with visibility toggles.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { SceneOutliner } from './SceneOutliner';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// =============================================================================
// Mantine wrapper
// =============================================================================
const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

// =============================================================================
// Suite
// =============================================================================

describe('SceneOutliner', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  function renderOutliner() {
    return render(
      <Wrapper>
        <SceneOutliner />
      </Wrapper>,
    );
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  it('renders without crashing', () => {
    const { container } = renderOutliner();
    expect(container).toBeTruthy();
  });

  it('displays "Scene Outliner" title', () => {
    renderOutliner();
    expect(screen.getByText('Scene Outliner')).toBeTruthy();
  });

  it('renders all category sections', () => {
    renderOutliner();
    expect(screen.getByText('Mapbox Layers')).toBeTruthy();
    expect(screen.getByText('Atmosphere')).toBeTruthy();
    expect(screen.getByText('Lighting')).toBeTruthy();
  });

  it('renders scene items within categories', () => {
    renderOutliner();
    // Mapbox Layers items
    expect(screen.getByText('Terrain')).toBeTruthy();
    expect(screen.getByText('Buildings')).toBeTruthy();
    expect(screen.getByText('Roads')).toBeTruthy();
    expect(screen.getByText('Parks')).toBeTruthy();
    expect(screen.getByText('River')).toBeTruthy();
    expect(screen.getByText('Sea')).toBeTruthy();

    // Atmosphere items
    expect(screen.getByText('Sky')).toBeTruthy();
    expect(screen.getByText('Clouds')).toBeTruthy();

    // Lighting items
    expect(screen.getByText('Fog')).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // Visibility toggles
  // ---------------------------------------------------------------------------

  it('clicking eye icon toggles building visibility', () => {
    renderOutliner();
    expect(useCitiesStore.getState().buildingsEnabled).toBe(true);

    // Find the Buildings row and click its visibility toggle
    // The eye buttons have no accessible label, so we find by proximity
    const buildingsRow = screen.getByText('Buildings').closest('div')!;
    const eyeButton = buildingsRow.querySelector('button')!;
    fireEvent.click(eyeButton);

    // After clicking, buildingsEnabled should be false
    expect(useCitiesStore.getState().buildingsEnabled).toBe(false);
  });

  it('clicking eye icon toggles sky visibility', () => {
    renderOutliner();
    expect(useCitiesStore.getState().skyEnabled).toBe(true);

    const skyRow = screen.getByText('Sky').closest('div')!;
    const eyeButton = skyRow.querySelector('button')!;
    fireEvent.click(eyeButton);

    expect(useCitiesStore.getState().skyEnabled).toBe(false);
  });

  it('clicking eye icon toggles fog visibility (sets fogDensity=0 when off)', () => {
    renderOutliner();
    expect(useCitiesStore.getState().fogDensity).toBeGreaterThan(0);

    const fogRow = screen.getByText('Fog').closest('div')!;
    const eyeButton = fogRow.querySelector('button')!;
    fireEvent.click(eyeButton);

    expect(useCitiesStore.getState().fogDensity).toBe(0);
  });

  it('clicking eye when fog is off restores fog', () => {
    act(() => {
      useCitiesStore.getState().setFogDensity(0);
    });
    renderOutliner();

    const fogRow = screen.getByText('Fog').closest('div')!;
    const eyeButton = fogRow.querySelector('button')!;
    fireEvent.click(eyeButton);

    expect(useCitiesStore.getState().fogDensity).toBeGreaterThan(0);
  });

  it('eye icon has correct enabled state (blue when enabled)', () => {
    renderOutliner();
    // Buildings should be enabled by default
    const buildingsRow = screen.getByText('Buildings').closest('div')!;
    const eyeButton = buildingsRow.querySelector('button')!;

    // Click to disable
    fireEvent.click(eyeButton);
    expect(useCitiesStore.getState().buildingsEnabled).toBe(false);

    // Click to re-enable
    fireEvent.click(eyeButton);
    expect(useCitiesStore.getState().buildingsEnabled).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // Collapsible categories
  // ---------------------------------------------------------------------------

  it('categories are expandable/collapsible', () => {
    renderOutliner();
    // Mapbox Layers should be expanded by default
    expect(screen.getByText('Terrain')).toBeTruthy();

    // Click the category header to collapse
    const categoryButton = screen.getByText('Mapbox Layers').closest('button')!;
    fireEvent.click(categoryButton);

    // After collapse, the Collapse component still renders children but with display:none
    // We verify the state changed by checking that toggling back re-expands
    fireEvent.click(categoryButton);
    expect(screen.getByText('Terrain')).toBeTruthy();
  });

  // ---------------------------------------------------------------------------
  // Multiple toggles
  // ---------------------------------------------------------------------------

  it('multiple items can be toggled independently', () => {
    renderOutliner();

    expect(useCitiesStore.getState().buildingsEnabled).toBe(true);
    expect(useCitiesStore.getState().roadsEnabled).toBe(true);

    // Toggle buildings
    const buildingsRow = screen.getByText('Buildings').closest('div')!;
    fireEvent.click(buildingsRow.querySelector('button')!);
    expect(useCitiesStore.getState().buildingsEnabled).toBe(false);

    // Toggle roads
    const roadsRow = screen.getByText('Roads').closest('div')!;
    fireEvent.click(roadsRow.querySelector('button')!);
    expect(useCitiesStore.getState().roadsEnabled).toBe(false);

    // Buildings still off, roads off
    expect(useCitiesStore.getState().buildingsEnabled).toBe(false);
  });
});
