import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useResizeObserver } from './useResizeObserver';

// ─── ResizeObserver mock ──────────────────────────────────────────────────────

type ResizeCallback = (entries: ResizeObserverEntry[]) => void;

let currentObserverCallback: ResizeCallback | null = null;
let observeSpy: ReturnType<typeof vi.fn>;
let disconnectSpy: ReturnType<typeof vi.fn>;

const triggerResize = (width: number, height: number) => {
  currentObserverCallback?.([{ contentRect: { width, height } } as unknown as ResizeObserverEntry]);
};

const originalResizeObserver = globalThis.ResizeObserver;

beforeEach(() => {
  currentObserverCallback = null;
  observeSpy = vi.fn();
  disconnectSpy = vi.fn();

  const observe = observeSpy;
  const disconnect = disconnectSpy;

  globalThis.ResizeObserver = class MockResizeObserver {
    constructor(callback: ResizeCallback) {
      currentObserverCallback = callback;
    }
    observe = observe;
    disconnect = disconnect;
    unobserve = vi.fn();
  } as unknown as typeof ResizeObserver;
});

afterEach(() => {
  globalThis.ResizeObserver = originalResizeObserver;
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function mountWithElement(onResize: (w: number, h: number) => void) {
  const { result, unmount } = renderHook(() => useResizeObserver(onResize));
  const el = document.createElement('div');
  act(() => result.current(el));
  return { el, unmount, result };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useResizeObserver', () => {
  it('should return a callback ref function', () => {
    // Arrange & Act
    const { result } = renderHook(() => useResizeObserver(vi.fn()));

    // Assert
    expect(typeof result.current).toBe('function');
  });

  it('should call observe on the element when attached', () => {
    // Arrange & Act
    mountWithElement(vi.fn());

    // Assert
    expect(observeSpy).toHaveBeenCalled();
  });

  it('should call onResize with width and height on resize event', () => {
    // Arrange
    const onResize = vi.fn();
    mountWithElement(onResize);

    // Act
    act(() => triggerResize(800, 600));

    // Assert
    expect(onResize).toHaveBeenCalledWith(800, 600);
  });

  it('should NOT call onResize when width is 0', () => {
    // Arrange
    const onResize = vi.fn();
    mountWithElement(onResize);

    // Act
    act(() => triggerResize(0, 600));

    // Assert
    expect(onResize).not.toHaveBeenCalled();
  });

  it('should NOT call onResize when height is 0', () => {
    // Arrange
    const onResize = vi.fn();
    mountWithElement(onResize);

    // Act
    act(() => triggerResize(800, 0));

    // Assert
    expect(onResize).not.toHaveBeenCalled();
  });

  it('should call onResize multiple times for multiple resize events', () => {
    // Arrange
    const onResize = vi.fn();
    mountWithElement(onResize);

    // Act
    act(() => triggerResize(400, 300));
    act(() => triggerResize(800, 600));

    // Assert
    expect(onResize).toHaveBeenCalledTimes(2);
    expect(onResize).toHaveBeenNthCalledWith(1, 400, 300);
    expect(onResize).toHaveBeenNthCalledWith(2, 800, 600);
  });

  it('should call disconnect on unmount', () => {
    // Arrange
    const { unmount } = mountWithElement(vi.fn());

    // Act
    act(() => unmount());

    // Assert
    expect(disconnectSpy).toHaveBeenCalled();
  });

  it('should call externalRef callback when element is attached', () => {
    // Arrange
    const externalRef = vi.fn();
    const { result } = renderHook(() => useResizeObserver(vi.fn(), externalRef));
    const el = document.createElement('div');

    // Act
    act(() => result.current(el));

    // Assert
    expect(externalRef).toHaveBeenCalledWith(el);
  });

  it('should call externalRef with null when null element is passed', () => {
    // Arrange
    const externalRef = vi.fn();
    const { result } = renderHook(() => useResizeObserver(vi.fn(), externalRef));

    // Act
    act(() => result.current(null));

    // Assert
    expect(externalRef).toHaveBeenCalledWith(null);
  });

  it('should not throw when receiving a null element', () => {
    // Arrange
    const { result } = renderHook(() => useResizeObserver(vi.fn()));

    // Act & Assert
    expect(() => act(() => result.current(null))).not.toThrow();
  });
});
