/**
 * DeckGLMap Tests — stateless component
 *
 * Tests the pure presentation component with props in, render out.
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import type { DeckGLMapProps } from './DeckGLMap';

// =============================================================================
// Mock react-map-gl/mapbox Map component
// =============================================================================

const mockOnMove = vi.fn();

vi.mock('react-map-gl/mapbox', () => ({
  Map: ({
    children,
    onLoad,
    onMove,
    ..._props
  }: {
    children?: React.ReactNode;
    onLoad?: (e: { target: unknown }) => void;
    onMove?: (...args: unknown[]) => void;
    [key: string]: unknown;
  }) => {
    // Store onMove for test access
    (window as any).__mockOnMove = onMove;

    // Simulate onLoad asynchronously
    setTimeout(() => {
      onLoad?.({ target: {} });
    }, 0);

    return <div data-testid="mock-map">{children}</div>;
  },
  useControl: () => ({
    setProps: vi.fn(),
    getCanvas: () => ({ style: {} }),
  }),
}));

// =============================================================================
// Import after mocks
// =============================================================================

import { DeckGLMap } from './DeckGLMap';

// =============================================================================
// Wrapper
// =============================================================================

const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

// =============================================================================
// Helpers
// =============================================================================

function renderMap(overrides?: Partial<DeckGLMapProps>) {
  const defaultProps: DeckGLMapProps = {
    layers: [],
    effects: [],
    viewState: { longitude: 0, latitude: 0, zoom: 14, pitch: 45, bearing: 0 },
    onViewStateChange: vi.fn(),
    mapStyle: 'mapbox://styles/mapbox/standard',
  };

  return render(
    <Wrapper>
      <DeckGLMap {...defaultProps} {...overrides} />
    </Wrapper>,
  );
}

// =============================================================================
// Suite
// =============================================================================

describe('DeckGLMap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (window as any).__mockOnMove = undefined;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  it('renders without crashing', () => {
    const { container } = renderMap();
    expect(container).toBeTruthy();
  });

  it('renders a Map component', () => {
    renderMap();
    expect(screen.getByTestId('mock-map')).toBeTruthy();
  });

  it('renders children inside the map', () => {
    renderMap({
      children: <div data-testid="child">child content</div>,
    });

    const mapEl = screen.getByTestId('mock-map');
    const child = mapEl.querySelector('[data-testid="child"]');
    expect(child).toBeTruthy();
    expect(child?.textContent).toBe('child content');
  });

  // ---------------------------------------------------------------------------
  // Callbacks
  // ---------------------------------------------------------------------------

  it('calls onLoad when map loads', async () => {
    const onLoad = vi.fn();
    renderMap({ onLoad });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('calls onViewStateChange when onMove is triggered', () => {
    const onViewStateChange = vi.fn();
    renderMap({ onViewStateChange });

    const storedOnMove = (window as any).__mockOnMove as
      | ((evt: unknown) => void)
      | undefined;
    expect(storedOnMove).toBeTypeOf('function');

    (storedOnMove as (evt: unknown) => void)({ viewState: { longitude: 1, latitude: 2, zoom: 15, pitch: 30, bearing: 10 } });

    expect(onViewStateChange).toHaveBeenCalledTimes(1);
    expect(onViewStateChange).toHaveBeenCalledWith(
      expect.objectContaining({
        viewState: expect.objectContaining({ longitude: 1, latitude: 2 }),
      }),
    );
  });

  // ---------------------------------------------------------------------------
  // Layers and effects (passed through to DeckGLOverlay)
  // ---------------------------------------------------------------------------

  it('accepts layers and effects props', () => {
    // DeckGLOverlay is a mock that returns null — the test verifies
    // that the component runs without errors when layers/effects are provided.
    const mockLayer = { id: 'test-layer', props: {} } as any;
    const mockEffect = { id: 'test-effect' } as any;

    const { container } = renderMap({
      layers: [mockLayer],
      effects: [mockEffect],
    });

    expect(container).toBeTruthy();
  });
});
