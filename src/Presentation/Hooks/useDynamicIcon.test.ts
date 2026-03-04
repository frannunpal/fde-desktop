import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDynamicIcon, useDynamicIconElement } from './useDynamicIcon';

describe('useDynamicIcon', () => {
  it('should return null when name is empty', () => {
    const { result } = renderHook(() => useDynamicIcon('', 'bi'));
    expect(result.current).toBeNull();
  });

  it('should return null initially before loading', () => {
    const { result } = renderHook(() => useDynamicIcon('BiHome', 'bi'));
    expect(result.current).toBeNull();
  });

  it('should return null for fc library initially', () => {
    const { result } = renderHook(() => useDynamicIcon('FcHome', 'fc'));
    expect(result.current).toBeNull();
  });
});

describe('useDynamicIconElement', () => {
  it('should return null when icon is null', () => {
    const { result } = renderHook(() => useDynamicIconElement('', 'bi'));
    expect(result.current).toBeNull();
  });

  it('should return null initially before icon loads', () => {
    const { result } = renderHook(() => useDynamicIconElement('BiHome', 'bi', { size: 20 }));
    expect(result.current).toBeNull();
  });
});
