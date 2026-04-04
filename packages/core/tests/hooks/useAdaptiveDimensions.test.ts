// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAdaptiveDimensions } from '../../src';

describe('useAdaptiveDimensions', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: originalInnerWidth });
  });

  it('returns mobile dimensions for screen < 768px', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 500 });

    const { result } = renderHook(() => useAdaptiveDimensions());

    expect(result.current.defaultWidth).toBe(300);
    expect(result.current.defaultHeight).toBe(500);
    expect(result.current.minWidth).toBe(280);
    expect(result.current.minHeight).toBe(400);
  });

  it('returns tablet dimensions for screen 768-1024px', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 850 });

    const { result } = renderHook(() => useAdaptiveDimensions());

    expect(result.current.defaultWidth).toBe(600);
    expect(result.current.defaultHeight).toBe(450);
    expect(result.current.minWidth).toBe(400);
    expect(result.current.minHeight).toBe(350);
  });

  it('returns desktop dimensions for screen 1024-1440px', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1200 });

    const { result } = renderHook(() => useAdaptiveDimensions());

    expect(result.current.defaultWidth).toBe(800);
    expect(result.current.defaultHeight).toBe(600);
    expect(result.current.minWidth).toBe(640);
    expect(result.current.minHeight).toBe(480);
  });

  it('returns large desktop dimensions for screen > 1440px', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1500 });

    const { result } = renderHook(() => useAdaptiveDimensions());

    expect(result.current.defaultWidth).toBe(1000);
    expect(result.current.defaultHeight).toBe(700);
    expect(result.current.minWidth).toBe(800);
    expect(result.current.minHeight).toBe(600);
  });

  it('updates dimensions on resize', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1200 });

    const { result } = renderHook(() => useAdaptiveDimensions());

    expect(result.current.defaultWidth).toBe(800);

    act(() => {
      Object.defineProperty(window, 'innerWidth', { writable: true, value: 500 });
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.defaultWidth).toBe(300);
  });
});
