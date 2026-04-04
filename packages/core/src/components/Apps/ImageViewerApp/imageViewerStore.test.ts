// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useImageViewerStore } from './imageViewerStore';

describe('imageViewerStore', () => {
  beforeEach(() => {
    useImageViewerStore.setState({ states: {} });
  });

  describe('initial state', () => {
    it('should return default values for unknown windowId', () => {
      const { getUserZoom, getFitToWindow, getDisplayZoom } = useImageViewerStore.getState();

      expect(getUserZoom('unknown-window')).toBe(100);
      expect(getFitToWindow('unknown-window')).toBe(true);
      expect(getDisplayZoom('unknown-window')).toBe(100);
    });
  });

  describe('setUserZoom', () => {
    it('should set userZoom and disable fitToWindow', () => {
      const { setUserZoom, getUserZoom, getFitToWindow } = useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
      });

      expect(getUserZoom('window-1')).toBe(150);
      expect(getFitToWindow('window-1')).toBe(false);
    });

    it('should preserve existing state when setting zoom', () => {
      const { setFitToWindow, setUserZoom, getUserZoom, getFitToWindow } =
        useImageViewerStore.getState();

      act(() => {
        setFitToWindow('window-1', true);
      });

      act(() => {
        setUserZoom('window-1', 200);
      });

      expect(getUserZoom('window-1')).toBe(200);
      expect(getFitToWindow('window-1')).toBe(false);
    });
  });

  describe('setFitToWindow', () => {
    it('should set fitToWindow without changing userZoom', () => {
      const { setUserZoom, setFitToWindow, getUserZoom, getFitToWindow } =
        useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
      });

      act(() => {
        setFitToWindow('window-1', true);
      });

      expect(getUserZoom('window-1')).toBe(150);
      expect(getFitToWindow('window-1')).toBe(true);
    });
  });

  describe('updateCalculatedZoom', () => {
    it('should calculate fit percentage based on dimensions', () => {
      const { updateCalculatedZoom, getCalculatedZoom } = useImageViewerStore.getState();

      act(() => {
        updateCalculatedZoom('window-1', { width: 800, height: 600 }, { width: 400, height: 300 });
      });

      expect(getCalculatedZoom('window-1')).toBe(50);
    });

    it('should calculate fit percentage when container is larger', () => {
      const { updateCalculatedZoom, getCalculatedZoom } = useImageViewerStore.getState();

      act(() => {
        updateCalculatedZoom('window-1', { width: 400, height: 300 }, { width: 800, height: 600 });
      });

      expect(getCalculatedZoom('window-1')).toBe(200);
    });

    it('should calculate fit percentage with aspect ratio difference', () => {
      const { updateCalculatedZoom, getCalculatedZoom } = useImageViewerStore.getState();

      act(() => {
        updateCalculatedZoom('window-1', { width: 800, height: 400 }, { width: 400, height: 300 });
      });

      expect(getCalculatedZoom('window-1')).toBe(50);
    });
  });

  describe('getDisplayZoom', () => {
    it('should return calculatedZoom when fitToWindow is true', () => {
      const { updateCalculatedZoom, setFitToWindow, getDisplayZoom, getFitToWindow } =
        useImageViewerStore.getState();

      act(() => {
        setFitToWindow('window-1', true);
        updateCalculatedZoom('window-1', { width: 800, height: 600 }, { width: 400, height: 300 });
      });

      expect(getDisplayZoom('window-1')).toBe(50);
      expect(getFitToWindow('window-1')).toBe(true);
    });

    it('should return userZoom when fitToWindow is false', () => {
      const { setUserZoom, updateCalculatedZoom, getDisplayZoom, getFitToWindow } =
        useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
        updateCalculatedZoom('window-1', { width: 800, height: 600 }, { width: 400, height: 300 });
      });

      expect(getFitToWindow('window-1')).toBe(false);
      expect(getDisplayZoom('window-1')).toBe(150);
    });
  });

  describe('reset', () => {
    it('should reset state to default values', () => {
      const { setUserZoom, reset, getUserZoom, getFitToWindow } = useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 200);
      });

      act(() => {
        reset('window-1');
      });

      expect(getUserZoom('window-1')).toBe(100);
      expect(getFitToWindow('window-1')).toBe(true);
    });
  });

  describe('multiple windows', () => {
    it('should maintain separate state for each window', () => {
      const { setUserZoom, getUserZoom, getFitToWindow } = useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
        setUserZoom('window-2', 200);
      });

      expect(getUserZoom('window-1')).toBe(150);
      expect(getUserZoom('window-2')).toBe(200);
      expect(getFitToWindow('window-1')).toBe(false);
      expect(getFitToWindow('window-2')).toBe(false);
    });

    it('should reset one window without affecting others', () => {
      const { setUserZoom, reset, getUserZoom } = useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
        setUserZoom('window-2', 200);
      });

      act(() => {
        reset('window-1');
      });

      expect(getUserZoom('window-1')).toBe(100);
      expect(getUserZoom('window-2')).toBe(200);
    });
  });

  describe('fitToWindow toggle behavior', () => {
    it('should not change userZoom when toggling fitToWindow off', () => {
      const { setUserZoom, setFitToWindow, getUserZoom, getFitToWindow } =
        useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
      });
      expect(getUserZoom('window-1')).toBe(150);
      expect(getFitToWindow('window-1')).toBe(false);

      act(() => {
        setFitToWindow('window-1', false);
      });
      expect(getUserZoom('window-1')).toBe(150);
      expect(getFitToWindow('window-1')).toBe(false);
    });

    it('should use calculatedZoom when fitToWindow is enabled', () => {
      const {
        setUserZoom,
        setFitToWindow,
        updateCalculatedZoom,
        getUserZoom,
        getCalculatedZoom,
        getDisplayZoom,
        getFitToWindow,
      } = useImageViewerStore.getState();

      act(() => {
        setUserZoom('window-1', 150);
        updateCalculatedZoom('window-1', { width: 800, height: 600 }, { width: 400, height: 300 });
        setFitToWindow('window-1', true);
      });

      expect(getUserZoom('window-1')).toBe(150);
      expect(getCalculatedZoom('window-1')).toBe(50);
      expect(getFitToWindow('window-1')).toBe(true);
      expect(getDisplayZoom('window-1')).toBe(50);
    });
  });
});
