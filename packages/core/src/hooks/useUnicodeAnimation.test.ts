import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('unicode-animations', () => ({
  spinners: {
    braille: { frames: ['⠋', '⠙'], interval: 100 },
    pulse: { frames: ['○', '◎', '●'], interval: 180 },
  },
}));

import { useUnicodeAnimation, useUnicodeAnimationElement } from './useUnicodeAnimation';

describe('useUnicodeAnimation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the first frame on mount', () => {
    // Arrange & Act
    const { result } = renderHook(() => useUnicodeAnimation('braille'));

    // Assert
    expect(result.current).toBe('⠋');
  });

  it('advances to the next frame after the spinner interval', () => {
    // Arrange
    const { result } = renderHook(() => useUnicodeAnimation('braille'));

    // Act
    act(() => {
      vi.advanceTimersByTime(100);
    });

    // Assert
    expect(result.current).toBe('⠙');
  });

  it('loops back to the first frame after the last frame', () => {
    // Arrange
    const { result } = renderHook(() => useUnicodeAnimation('braille'));

    // Act: advance past both frames
    act(() => {
      vi.advanceTimersByTime(200);
    });

    // Assert: wraps around to frame 0
    expect(result.current).toBe('⠋');
  });

  it('uses the correct interval for each spinner', () => {
    // Arrange
    const { result } = renderHook(() => useUnicodeAnimation('pulse'));

    // Act: advance by braille interval (100ms) — should NOT change pulse (180ms)
    act(() => {
      vi.advanceTimersByTime(100);
    });

    // Assert: still on first frame
    expect(result.current).toBe('○');

    // Act: advance the remaining 80ms
    act(() => {
      vi.advanceTimersByTime(80);
    });

    // Assert: now on second frame
    expect(result.current).toBe('◎');
  });

  it('clears the interval on unmount', () => {
    // Arrange
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    const { unmount } = renderHook(() => useUnicodeAnimation('braille'));

    // Act
    unmount();

    // Assert
    expect(clearIntervalSpy).toHaveBeenCalled();
  });
});

describe('useUnicodeAnimationElement', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns a ReactElement with the current frame', () => {
    // Arrange & Act
    const { result } = renderHook(() => useUnicodeAnimationElement('braille'));

    // Assert
    const element = result.current;
    expect(element).toBeTruthy();
    expect(element.type).toBe('span');
    expect((element.props as { children: string }).children).toBe('⠋');
  });

  it('applies monospace font by default', () => {
    // Arrange & Act
    const { result } = renderHook(() => useUnicodeAnimationElement('braille'));

    // Assert
    const element = result.current;
    expect((element.props as { style: { fontFamily: string } }).style.fontFamily).toBe('monospace');
  });

  it('merges extra props onto the span', () => {
    // Arrange & Act
    const { result } = renderHook(() =>
      useUnicodeAnimationElement('braille', { className: 'my-class' }),
    );

    // Assert
    const element = result.current;
    expect((element.props as { className: string }).className).toBe('my-class');
  });
});
