// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';
import { makeWindow } from '@/Shared/Testing/Utils/makeWindow';

const localStorageMock = createLocalStorageMock();

vi.stubGlobal('localStorage', localStorageMock);

const { useDesktopStore, resetWindowManager } = await import('@presentation/Store/desktopStore');
const { useCloseModalStore } = await import('@presentation/Store/closeModalStore');
const { useCloseInterceptor, getCloseInterceptor } =
  await import('@presentation/Hooks/useCloseInterceptor');

describe('useCloseInterceptor with modal store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();
    resetDesktopStore(useDesktopStore, localStorageMock, resetWindowManager);
    useCloseModalStore.getState().closeModal();
  });

  it('should register a close interceptor when window is mounted', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => true);

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: () => {},
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    expect(interceptor).toBeDefined();
  });

  it('should call openModal when close interceptor returns false (isDirty)', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => true);
    const handleDiscard = vi.fn();

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: handleDiscard,
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    act(() => {
      if (interceptor) {
        interceptor();
      }
    });

    const state = useCloseModalStore.getState();
    expect(state.isOpen).toBe(true);
    expect(state.windowId).toBe(windowId);
    expect(state.onSave).toBeDefined();
    expect(state.onDiscard).toBeDefined();
  });

  it('should not open modal when close interceptor returns true (not dirty)', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => false);

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: () => {},
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    if (interceptor) {
      const result = interceptor();
      expect(result).toBe(true);
    }

    const state = useCloseModalStore.getState();
    expect(state.isOpen).toBe(false);
    expect(state.windowId).toBeNull();
  });

  it('should close modal when closeModal is called', () => {
    useCloseModalStore.getState().openModal(
      'win1',
      () => {},
      () => {},
    );

    useCloseModalStore.getState().closeModal();

    const state = useCloseModalStore.getState();
    expect(state.isOpen).toBe(false);
    expect(state.windowId).toBeNull();
    expect(state.onSave).toBeNull();
    expect(state.onDiscard).toBeNull();
  });

  it('should register onSave callback and call it when modal save is triggered', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => true);
    const handleDiscard = vi.fn();
    const handleSave = vi.fn();

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: handleDiscard,
        onSave: handleSave,
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    act(() => {
      if (interceptor) {
        interceptor();
      }
    });

    const state = useCloseModalStore.getState();
    expect(state.onSave).toBeDefined();

    act(() => {
      state.onSave?.();
    });

    expect(handleSave).toHaveBeenCalledTimes(1);
  });

  it('should call onDiscard when modal discard is triggered', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => true);
    const handleDiscard = vi.fn();

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: handleDiscard,
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    act(() => {
      if (interceptor) {
        interceptor();
      }
    });

    const state = useCloseModalStore.getState();
    act(() => {
      state.onDiscard?.();
    });

    expect(handleDiscard).toHaveBeenCalledTimes(1);
  });

  it('should call onSave handler from hook when onSave callback is invoked', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => true);
    const handleDiscard = vi.fn();
    const handleSave = vi.fn();

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: handleDiscard,
        onSave: handleSave,
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    act(() => {
      if (interceptor) {
        interceptor();
      }
    });

    const state = useCloseModalStore.getState();
    expect(state.onSave).toBeDefined();

    act(() => {
      state.onSave?.();
    });

    expect(handleSave).toHaveBeenCalledTimes(1);
  });

  it('should call onDiscard handler from hook when onDiscard callback is invoked', () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;
    const isDirtyGetter = vi.fn(() => true);
    const handleDiscard = vi.fn();

    renderHook(() =>
      useCloseInterceptor({
        isDirtyGetter,
        windowId,
        onDiscard: handleDiscard,
      }),
    );

    const interceptor = getCloseInterceptor(windowId);
    act(() => {
      if (interceptor) {
        interceptor();
      }
    });

    const state = useCloseModalStore.getState();
    expect(state.onDiscard).toBeDefined();

    act(() => {
      state.onDiscard?.();
    });

    expect(handleDiscard).toHaveBeenCalledTimes(1);
  });

  it('should use updated isDirtyGetter when getter changes between renders', async () => {
    const win = makeWindow({ id: 'win1', isOpen: true });
    useDesktopStore.getState().openWindow(win);
    const windowId = win.id;

    const handleDiscard = vi.fn();

    const { rerender } = renderHook(
      ({ isDirty }) =>
        useCloseInterceptor({
          isDirtyGetter: () => isDirty,
          windowId,
          onDiscard: handleDiscard,
        }),
      { initialProps: { isDirty: false } },
    );

    let interceptor = getCloseInterceptor(windowId);
    expect(interceptor?.()).toBe(true);

    rerender({ isDirty: true });

    interceptor = getCloseInterceptor(windowId);
    act(() => {
      const result = interceptor?.();
      expect(result).toBe(false);
    });

    const state = useCloseModalStore.getState();
    expect(state.isOpen).toBe(true);
    expect(state.windowId).toBe(windowId);
  });
});
