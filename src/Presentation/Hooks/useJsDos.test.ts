// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useJsDos } from './useJsDos';
import { JsDosAdapter } from '@infrastructure/Adapters/JsDosAdapter';

vi.mock('@infrastructure/Adapters/JsDosAdapter');

const MockedJsDosAdapter = vi.mocked(JsDosAdapter);

const makeAdapterInstance = () => ({
  loadBundle: vi.fn().mockResolvedValue(undefined),
  destroy: vi.fn(),
  exit: vi.fn().mockResolvedValue(undefined),
  restart: vi.fn().mockResolvedValue(undefined),
  pause: vi.fn(),
  resume: vi.fn(),
  mute: vi.fn(),
  unmute: vi.fn(),
  setVolume: vi.fn(),
  getState: vi.fn().mockReturnValue({
    isRunning: false,
    isPaused: false,
    isMuted: false,
    volume: 1,
    isLoading: false,
    error: null,
    bundleUrl: null,
    bundleName: null,
  }),
});

describe('useJsDos', () => {
  let adapterInstance: ReturnType<typeof makeAdapterInstance>;

  beforeEach(() => {
    adapterInstance = makeAdapterInstance();
    MockedJsDosAdapter.mockImplementation(function () {
      return adapterInstance as unknown as JsDosAdapter;
    });
  });

  describe('initial state', () => {
    it('should start with isLoading: false when no autoLoad', () => {
      const { result } = renderHook(() => useJsDos());

      expect(result.current.isLoading).toBe(false);
      expect(result.current.isRunning).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.isPaused).toBe(false);
      expect(result.current.isMuted).toBe(false);
      expect(result.current.volume).toBe(1);
    });

    it('should start with isLoading: true when autoLoad is provided', () => {
      const { result } = renderHook(() =>
        useJsDos({ autoLoad: { url: '/doom.jsdos', name: 'DOOM' } }),
      );

      expect(result.current.isLoading).toBe(true);
    });

    it('should create JsDosAdapter on mount', () => {
      renderHook(() => useJsDos());

      expect(MockedJsDosAdapter).toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('should destroy the adapter on unmount', () => {
      const { unmount } = renderHook(() => useJsDos());

      unmount();

      expect(adapterInstance.destroy).toHaveBeenCalled();
    });
  });

  describe('loadBundle', () => {
    it('should set error state when containerRef is null', async () => {
      const { result } = renderHook(() => useJsDos());

      await act(async () => {
        await result.current.loadBundle('/doom.jsdos');
      });

      expect(result.current.error).toBe('Container not ready');
    });

    it('should call adapter.loadBundle when container and adapter are ready', async () => {
      const { result } = renderHook(() => useJsDos());
      const container = document.createElement('div');

      Object.defineProperty(result.current.containerRef, 'current', {
        value: container,
        writable: true,
      });

      await act(async () => {
        await result.current.loadBundle('/doom.jsdos', 'DOOM');
      });

      expect(adapterInstance.loadBundle).toHaveBeenCalledWith(container, '/doom.jsdos', 'DOOM');
    });

    it('should set error state when adapter.loadBundle throws', async () => {
      adapterInstance.loadBundle.mockRejectedValue(new Error('Load failed'));
      const { result } = renderHook(() => useJsDos());
      const container = document.createElement('div');
      Object.defineProperty(result.current.containerRef, 'current', {
        value: container,
        writable: true,
      });

      await act(async () => {
        await result.current.loadBundle('/doom.jsdos');
      });

      expect(result.current.error).toBe('Load failed');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('exit', () => {
    it('should call adapter.exit when exit() is called', async () => {
      const { result } = renderHook(() => useJsDos());

      await act(async () => {
        await result.current.exit();
      });

      expect(adapterInstance.exit).toHaveBeenCalled();
    });
  });

  describe('restart', () => {
    it('should exit, clear container, and reload bundle', async () => {
      adapterInstance.getState.mockReturnValue({
        isRunning: true,
        isPaused: false,
        isMuted: false,
        volume: 100,
        isLoading: false,
        error: null,
        bundleUrl: '/doom.jsdos',
        bundleName: 'DOOM',
      });

      const { result } = renderHook(() => useJsDos());
      const container = document.createElement('div');
      container.innerHTML = '<canvas>stale content</canvas>';

      Object.defineProperty(result.current.containerRef, 'current', {
        value: container,
        writable: true,
      });

      await act(async () => {
        await result.current.restart();
      });

      expect(adapterInstance.exit).toHaveBeenCalled();
      expect(container.innerHTML).toBe('');
      expect(adapterInstance.loadBundle).toHaveBeenCalledWith(container, '/doom.jsdos', 'DOOM');
    });

    it('should do nothing when no bundleUrl', async () => {
      adapterInstance.getState.mockReturnValue({
        isRunning: false,
        isPaused: false,
        isMuted: false,
        volume: 100,
        isLoading: false,
        error: null,
        bundleUrl: null,
        bundleName: null,
      });

      const { result } = renderHook(() => useJsDos());

      await act(async () => {
        await result.current.restart();
      });

      expect(adapterInstance.exit).not.toHaveBeenCalled();
      expect(adapterInstance.loadBundle).not.toHaveBeenCalled();
    });

    it('should set error state when loadBundle fails during restart', async () => {
      adapterInstance.getState.mockReturnValue({
        isRunning: true,
        isPaused: false,
        isMuted: false,
        volume: 100,
        isLoading: false,
        error: null,
        bundleUrl: '/doom.jsdos',
        bundleName: 'DOOM',
      });
      adapterInstance.loadBundle.mockRejectedValueOnce(new Error('Reload failed'));

      const { result } = renderHook(() => useJsDos());
      const container = document.createElement('div');

      Object.defineProperty(result.current.containerRef, 'current', {
        value: container,
        writable: true,
      });

      await act(async () => {
        await result.current.restart();
      });

      expect(result.current.error).toBe('Reload failed');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('controls', () => {
    it('should call adapter.pause when pause() is called', () => {
      const { result } = renderHook(() => useJsDos());

      act(() => result.current.pause());

      expect(adapterInstance.pause).toHaveBeenCalled();
    });

    it('should call adapter.resume when resume() is called', () => {
      const { result } = renderHook(() => useJsDos());

      act(() => result.current.resume());

      expect(adapterInstance.resume).toHaveBeenCalled();
    });

    it('should call adapter.mute when mute() is called', () => {
      const { result } = renderHook(() => useJsDos());

      act(() => result.current.mute());

      expect(adapterInstance.mute).toHaveBeenCalled();
    });

    it('should call adapter.unmute when unmute() is called', () => {
      const { result } = renderHook(() => useJsDos());

      act(() => result.current.unmute());

      expect(adapterInstance.unmute).toHaveBeenCalled();
    });

    it('should call adapter.setVolume when setVolume() is called', () => {
      const { result } = renderHook(() => useJsDos());

      act(() => result.current.setVolume(0.5));

      expect(adapterInstance.setVolume).toHaveBeenCalledWith(0.5);
    });
  });
});
