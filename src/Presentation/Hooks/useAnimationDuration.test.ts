import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useSettingsStore } = await import('@presentation/Store/settingsStore');
const { useAnimationDuration } = await import('./useAnimationDuration');

describe('useAnimationDuration', () => {
  beforeEach(() => {
    localStorageMock.clear();
    useSettingsStore.setState({ animationDuration: 0.3 });
  });

  it('returns the current duration from store', () => {
    const { result } = renderHook(() => useAnimationDuration());
    expect(result.current.duration).toBe(0.3);
  });

  it('generates windowVariants with correct duration', () => {
    useSettingsStore.setState({ animationDuration: 0.5 });
    const { result } = renderHook(() => useAnimationDuration());

    const visible = result.current.windowVariants.visible as { transition?: { duration?: number } };
    const exit = result.current.windowVariants.exit as { transition?: { duration?: number } };

    expect(visible.transition).toHaveProperty('duration', 0.5);
    expect(exit.transition).toHaveProperty('duration', 0.5);
  });

  it('generates panelVariants with correct duration', () => {
    useSettingsStore.setState({ animationDuration: 0.7 });
    const { result } = renderHook(() => useAnimationDuration());

    const animate = result.current.panelVariants.animate as { transition?: { duration?: number } };
    const exit = result.current.panelVariants.exit as { transition?: { duration?: number } };

    expect(animate.transition).toHaveProperty('duration', 0.7);
    expect(exit.transition).toHaveProperty('duration', 0.7);
  });

  it('uses store duration for easeIn and easeOut', () => {
    useSettingsStore.setState({ animationDuration: 0.8 });
    const { result } = renderHook(() => useAnimationDuration());

    expect(result.current.easeIn.duration).toBe(0.8);
    expect(result.current.easeOut.duration).toBe(0.8);
  });

  it('minimizeVariant and restoreVariant keep fixed duration (0.3s)', () => {
    useSettingsStore.setState({ animationDuration: 0.9 });
    const { result } = renderHook(() => useAnimationDuration());

    const minimize = result.current.minimizeVariant(100, 100);
    const restore = result.current.restoreVariant(100, 100);

    expect(minimize.transition).toHaveProperty('duration', 0.3);
    expect(restore.transition).toHaveProperty('duration', 0.3);
  });

  it('maximizeTransition keeps fixed duration (0.25s)', () => {
    useSettingsStore.setState({ animationDuration: 0.9 });
    const { result } = renderHook(() => useAnimationDuration());

    expect(result.current.maximizeTransition).toHaveProperty('duration', 0.25);
  });

  it('responds to store changes', () => {
    const { result, rerender } = renderHook(() => useAnimationDuration());

    expect(result.current.duration).toBe(0.3);

    act(() => {
      useSettingsStore.getState().setAnimationDuration(0.6);
    });
    rerender();

    expect(result.current.duration).toBe(0.6);
  });

  it('applies fast animations when duration is 0.1', () => {
    useSettingsStore.setState({ animationDuration: 0.1 });
    const { result } = renderHook(() => useAnimationDuration());

    expect(result.current.duration).toBe(0.1);
    expect(result.current.easeIn.duration).toBe(0.1);
    expect(result.current.easeOut.duration).toBe(0.1);
  });

  it('applies slow animations when duration is 1.0', () => {
    useSettingsStore.setState({ animationDuration: 1.0 });
    const { result } = renderHook(() => useAnimationDuration());

    expect(result.current.duration).toBe(1.0);
    expect(result.current.easeIn.duration).toBe(1.0);
    expect(result.current.easeOut.duration).toBe(1.0);
  });
});
