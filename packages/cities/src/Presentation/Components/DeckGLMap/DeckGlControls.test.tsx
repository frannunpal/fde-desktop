/**
 * DeckGlControls Tests
 *
 * Covers MapControls (zoom +/−, reset north) and DeckGlControls (Theatre button).
 * Critical regression: MapControls and DeckGlControls must NOT overlap — both were
 * positioned at top:8/left:8 which hid the + zoom button behind the Theatre button.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { MapControls, DeckGlControls } from './DeckGlControls';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const makeMap = () => ({
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  resetNorth: vi.fn(),
});

function renderWithMantine(ui: React.ReactNode) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

// ─── MapControls ─────────────────────────────────────────────────────────────

describe('MapControls', () => {
  it('renders + and − and compass buttons', () => {
    const map = makeMap();
    renderWithMantine(<MapControls mapInstance={map} />);
    expect(screen.getByText('+')).toBeTruthy();
    expect(screen.getByText('−')).toBeTruthy();
    expect(screen.getByText('🧭')).toBeTruthy();
  });

  it('clicking + calls zoomIn', () => {
    const map = makeMap();
    renderWithMantine(<MapControls mapInstance={map} />);
    fireEvent.click(screen.getByText('+'));
    expect(map.zoomIn).toHaveBeenCalledWith({ duration: 300 });
  });

  it('clicking − calls zoomOut', () => {
    const map = makeMap();
    renderWithMantine(<MapControls mapInstance={map} />);
    fireEvent.click(screen.getByText('−'));
    expect(map.zoomOut).toHaveBeenCalledWith({ duration: 300 });
  });

  it('clicking 🧭 calls resetNorth', () => {
    const map = makeMap();
    renderWithMantine(<MapControls mapInstance={map} />);
    fireEvent.click(screen.getByText('🧭'));
    expect(map.resetNorth).toHaveBeenCalledWith({ duration: 300 });
  });

  it('does not crash when mapInstance is null', () => {
    renderWithMantine(<MapControls mapInstance={null} />);
    expect(screen.getByText('+')).toBeTruthy();
  });

  it('+ button has position: absolute container at top:8 left:8', () => {
    const { container } = renderWithMantine(<MapControls mapInstance={null} />);
    const wrapper = container.querySelector('div') as HTMLElement;
    expect(wrapper.style.position).toBe('absolute');
    expect(wrapper.style.top).toBe('8px');
    expect(wrapper.style.left).toBe('8px');
  });
});

// ─── DeckGlControls ──────────────────────────────────────────────────────────

describe('DeckGlControls', () => {
  it('renders nothing when onTheatreToggle is undefined', () => {
    const { container } = renderWithMantine(<DeckGlControls />);
    expect(container.querySelector('div')).toBeNull();
  });

  it('renders Theatre emoji button when onTheatreToggle is provided', () => {
    const toggle = vi.fn();
    renderWithMantine(<DeckGlControls onTheatreToggle={toggle} />);
    expect(screen.getByText('🎭')).toBeTruthy();
  });

  it('clicking 🎭 calls onTheatreToggle', () => {
    const toggle = vi.fn();
    renderWithMantine(<DeckGlControls onTheatreToggle={toggle} />);
    fireEvent.click(screen.getByText('🎭'));
    expect(toggle).toHaveBeenCalledOnce();
  });

  it('Theatre button container is positioned BELOW MapControls column (top >= 100)', () => {
    // Regression: DeckGlControls was at top:8 same as MapControls, covering the + button.
    // It must be positioned below the MapControls column (3 buttons + fps ≈ 106px).
    const toggle = vi.fn();
    const { container } = renderWithMantine(<DeckGlControls onTheatreToggle={toggle} />);
    const wrapper = container.querySelector('div') as HTMLElement;
    const topValue = parseInt(wrapper.style.top, 10);
    expect(topValue).toBeGreaterThanOrEqual(100);
  });

  it('Theatre button container uses same left:8 as MapControls', () => {
    const toggle = vi.fn();
    const { container } = renderWithMantine(<DeckGlControls onTheatreToggle={toggle} />);
    const wrapper = container.querySelector('div') as HTMLElement;
    expect(wrapper.style.left).toBe('8px');
  });
});

// ─── Overlap regression ───────────────────────────────────────────────────────

describe('MapControls + DeckGlControls overlap regression', () => {
  it('Theatre button top > MapControls top so they do not overlap', () => {
    const map = makeMap();
    const toggle = vi.fn();
    const { container: mapContainer } = renderWithMantine(<MapControls mapInstance={map} />);
    const { container: theatreContainer } = renderWithMantine(
      <DeckGlControls onTheatreToggle={toggle} />,
    );

    const mapTop = parseInt((mapContainer.querySelector('div') as HTMLElement).style.top, 10);
    const theatreTop = parseInt(
      (theatreContainer.querySelector('div') as HTMLElement).style.top,
      10,
    );

    // Theatre must be below the MapControls cluster
    expect(theatreTop).toBeGreaterThan(mapTop);
  });
});
