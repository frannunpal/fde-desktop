import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TimelineRail } from './TimelineRail';

describe('TimelineRail', () => {
  it('renders the hour labels', () => {
    render(<TimelineRail timeOfDay={12} onSeek={() => {}} />);
    expect(screen.getByText('0h')).toBeDefined();
    expect(screen.getByText('6h')).toBeDefined();
    expect(screen.getByText('12h')).toBeDefined();
    expect(screen.getByText('18h')).toBeDefined();
    expect(screen.getByText('24h')).toBeDefined();
  });

  it('renders the current-time marker as HH:MM', () => {
    render(<TimelineRail timeOfDay={7.5} onSeek={() => {}} />);
    expect(screen.getByText('07:30')).toBeDefined();
  });

  it('calls onSeek with the clicked hour', () => {
    const onSeek = vi.fn();
    render(<TimelineRail timeOfDay={12} onSeek={onSeek} />);
    const rail = screen.getByTestId('city-log-timeline');
    // Rail height: stub getBoundingClientRect to a known 240px → top = 0h, bottom = 24h
    const rect = { top: 0, height: 240, bottom: 240, left: 0, right: 34, width: 34, x: 0, y: 0 };
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
    fireEvent.click(rail, { clientY: 120 }); // middle → 12h
    expect(onSeek).toHaveBeenCalledWith(expect.closeTo(12, 0.5));
  });

  it('seeks to 0 when clicking the top', () => {
    const onSeek = vi.fn();
    render(<TimelineRail timeOfDay={12} onSeek={onSeek} />);
    const rail = screen.getByTestId('city-log-timeline');
    const rect = { top: 0, height: 240, bottom: 240, left: 0, right: 34, width: 34, x: 0, y: 0 };
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
    fireEvent.click(rail, { clientY: 0 });
    expect(onSeek).toHaveBeenCalledWith(0);
  });

  it('clicking the marker re-seeks to the current time', () => {
    const onSeek = vi.fn();
    render(<TimelineRail timeOfDay={18} onSeek={onSeek} />);
    const marker = screen.getByTestId('timeline-marker');
    fireEvent.click(marker);
    expect(onSeek).toHaveBeenCalledWith(18);
  });

  it('calls onScrollBy with the wheel delta (rail is the scroll control)', () => {
    const onScrollBy = vi.fn();
    render(<TimelineRail timeOfDay={12} onSeek={() => {}} onScrollBy={onScrollBy} />);
    const rail = screen.getByTestId('city-log-timeline');
    fireEvent.wheel(rail, { deltaY: 120 });
    expect(onScrollBy).toHaveBeenCalledWith(120);
  });

  it('renders the position thumb when viewportHour is set', () => {
    const { rerender } = render(<TimelineRail timeOfDay={12} onSeek={() => {}} />);
    expect(screen.queryByTestId('timeline-thumb')).toBeNull();
    rerender(<TimelineRail timeOfDay={12} onSeek={() => {}} viewportHour={6} />);
    expect(screen.getByTestId('timeline-thumb')).toBeDefined();
  });
});
