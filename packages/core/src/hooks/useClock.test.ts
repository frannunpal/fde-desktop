import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useClock } from './useClock';

describe('useClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns a time string in HH:MM format', () => {
    // Arrange
    vi.setSystemTime(new Date('2024-01-15T14:35:00'));

    // Act
    const { result } = renderHook(() => useClock());

    // Assert: contains HH:MM (locale may append AM/PM)
    expect(result.current).toMatch(/\d{1,2}:\d{2}/);
  });

  it('updates the time every second', () => {
    // Arrange
    vi.setSystemTime(new Date('2024-01-15T14:35:00'));
    const { result } = renderHook(() => useClock());
    const initialTime = result.current;

    // Act: advance 60 seconds so the minute changes
    act(() => {
      vi.setSystemTime(new Date('2024-01-15T14:36:00'));
      vi.advanceTimersByTime(1000);
    });

    // Assert
    expect(result.current).not.toBe(initialTime);
  });

  it('clears the interval on unmount', () => {
    // Arrange
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    const { unmount } = renderHook(() => useClock());

    // Act
    unmount();

    // Assert
    expect(clearIntervalSpy).toHaveBeenCalled();
  });
});
