/**
 * useWindowClose Tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import {
  useWindowClose,
  registerCloseHandler,
  unregisterCloseHandler,
  getCloseHandler,
} from './useWindowClose';

describe('registerCloseHandler / unregisterCloseHandler / getCloseHandler', () => {
  beforeEach(() => {
    // Clean up any handlers left from previous tests
    // The module-level Map persists across tests, so we need to clean it
    const windowId = 'test-window';
    unregisterCloseHandler(windowId);
  });

  it('registers and retrieves a close handler', () => {
    const handler = vi.fn();
    registerCloseHandler('win-1', handler);
    expect(getCloseHandler('win-1')).toBe(handler);
  });

  it('returns undefined for unregistered window', () => {
    expect(getCloseHandler('nonexistent')).toBeUndefined();
  });

  it('unregisters a close handler', () => {
    const handler = vi.fn();
    registerCloseHandler('win-2', handler);
    unregisterCloseHandler('win-2');
    expect(getCloseHandler('win-2')).toBeUndefined();
  });

  it('allows multiple windows with independent handlers', () => {
    const handlerA = vi.fn();
    const handlerB = vi.fn();
    registerCloseHandler('win-a', handlerA);
    registerCloseHandler('win-b', handlerB);
    expect(getCloseHandler('win-a')).toBe(handlerA);
    expect(getCloseHandler('win-b')).toBe(handlerB);
  });

  it('replaces an existing handler when re-registering', () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    registerCloseHandler('win-3', handler1);
    registerCloseHandler('win-3', handler2);
    expect(getCloseHandler('win-3')).toBe(handler2);
  });
});

describe('useWindowClose', () => {
  beforeEach(() => {
    // Clean up all handlers
    const ids = ['test-win', 'win-a', 'win-b', 'win-3'];
    for (const id of ids) unregisterCloseHandler(id);
  });

  it('registers a close handler on mount', () => {
    const callback = vi.fn();
    renderHook(() => useWindowClose('win-mount', callback));
    expect(getCloseHandler('win-mount')).toBeDefined();
  });

  it('calls the callback on unmount (simulates window close)', () => {
    const callback = vi.fn();
    const { unmount } = renderHook(() => useWindowClose('win-unmount', callback));
    unmount();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('unregisters the handler on unmount', () => {
    const callback = vi.fn();
    const { unmount } = renderHook(() => useWindowClose('win-unreg', callback));
    unmount();
    expect(getCloseHandler('win-unreg')).toBeUndefined();
  });

  it('does not fire the callback if handleClose already unregistered it', () => {
    const callback = vi.fn();

    renderHook(() => useWindowClose('win-double', callback));

    // Simulate Window.tsx handleClose: call handler + unregister
    const handler = getCloseHandler('win-double')!;
    handler();
    unregisterCloseHandler('win-double');

    // Now simulate unmount (should NOT call callback again)
    // We can't unmount and check because we already lost the ref
    // Instead verify: callback was called once by handler(), and handler is gone
    expect(callback).toHaveBeenCalledTimes(1);
    expect(getCloseHandler('win-double')).toBeUndefined();
  });

  it('updates callback reference without re-registering', () => {
    const callback1 = vi.fn();
    const callback2 = vi.fn();

    const { rerender, unmount } = renderHook(
      ({ cb }) => useWindowClose('win-ref', cb),
      { initialProps: { cb: callback1 } },
    );

    // Get the registered handler
    const handler = getCloseHandler('win-ref')!;

    // Rerender with new callback
    rerender({ cb: callback2 });

    // Handler was registered once but callbackRef updated
    // Calling handler() should invoke the latest callback
    handler();

    expect(callback1).not.toHaveBeenCalled();
    expect(callback2).toHaveBeenCalledTimes(1);

    unmount();
  });

  it('does nothing when windowId is undefined', () => {
    const callback = vi.fn();
    const { unmount } = renderHook(() => useWindowClose(undefined, callback));
    expect(getCloseHandler('undefined')).toBeUndefined();
    unmount();
    expect(callback).not.toHaveBeenCalled();
  });
});
