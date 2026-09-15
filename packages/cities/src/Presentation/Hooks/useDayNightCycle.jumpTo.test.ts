import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useDayNightCycle } from './useDayNightCycle';

describe('useDayNightCycle — jumpTo + reverse', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-03T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('jumpTo sets the store time and local time', () => {
    useCitiesStore.getState().setTimeSpeed(60);
    const { result } = renderHook(() => useDayNightCycle());
    act(() => {
      result.current.jumpTo(8);
    });
    expect(useCitiesStore.getState().timeOfDay).toBe(8);
    expect(result.current.timeOfDay).toBe(8);
  });

  it('jumpTo wraps values outside 0-24', () => {
    const { result } = renderHook(() => useDayNightCycle());
    act(() => {
      result.current.jumpTo(26);
    });
    expect(useCitiesStore.getState().timeOfDay).toBe(2);
  });

  it('negative timeSpeed advances the clock backwards', () => {
    useCitiesStore.getState().setTimeOfDay(12);
    useCitiesStore.getState().setTimeSpeed(-360);
    const { result } = renderHook(() => useDayNightCycle());
    // Baseline starts at current hour 12; after fake advance of 1 minute real,
    // elapsed sim hours = (60s / 3600) * -360 = -6 → 12 - 6 = 6
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(useCitiesStore.getState().timeOfDay).toBeLessThan(12);
    expect(result.current.timeOfDay).toBeLessThan(12);
  });

  it('pause (timeSpeed = 0) freezes the clock', () => {
    useCitiesStore.getState().setTimeOfDay(10);
    useCitiesStore.getState().setTimeSpeed(0);
    const { result } = renderHook(() => useDayNightCycle());
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.timeOfDay).toBeCloseTo(10, 2);
  });
});
