import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCityClock } from './useCityClock';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../../Infrastructure/Stores/citiesUIStore';

describe('useCityClock', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
    useCitiesUIStore.getState().reset();
  });

  it('formats the simulated time as HH:MM', () => {
    useCitiesStore.getState().setTimeOfDay(14.5);
    const { result } = renderHook(() => useCityClock());
    expect(result.current.timeLabel).toBe('14:30');
    expect(result.current.timeOfDay).toBe(14.5);
  });

  it('wraps negative hours to 24h', () => {
    useCitiesStore.getState().setTimeOfDay(-1);
    const { result } = renderHook(() => useCityClock());
    expect(result.current.timeLabel).toBe('23:00');
  });

  it('toggles the panel open state', () => {
    const { result } = renderHook(() => useCityClock());
    expect(result.current.panelOpen).toBe(false);
    act(() => {
      result.current.togglePanel();
    });
    expect(result.current.panelOpen).toBe(true);
    act(() => {
      result.current.togglePanel();
    });
    expect(result.current.panelOpen).toBe(false);
  });
});
