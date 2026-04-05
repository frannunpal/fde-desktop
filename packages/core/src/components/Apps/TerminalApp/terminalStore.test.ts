import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';
import { useTerminalStore } from './terminalStore';

describe('terminalStore', () => {
  beforeEach(() => {
    useTerminalStore.setState({ states: {} });
  });

  describe('initial state', () => {
    it('should return default scrollback (5000) for unknown windowId', () => {
      const { getScrollback } = useTerminalStore.getState();

      expect(getScrollback('unknown-window')).toBe(5000);
    });

    it('should return default shell (/bin/zsh) for unknown windowId', () => {
      const { getShell } = useTerminalStore.getState();

      expect(getShell('unknown-window')).toBe('/bin/zsh');
    });
  });

  describe('setScrollback', () => {
    it('should set scrollback value for a window', () => {
      const { setScrollback, getScrollback } = useTerminalStore.getState();

      act(() => {
        setScrollback('window-1', 10000);
      });

      expect(getScrollback('window-1')).toBe(10000);
    });

    it('should preserve existing shell when setting scrollback', () => {
      const { setShell, setScrollback, getShell, getScrollback } = useTerminalStore.getState();

      act(() => {
        setShell('window-1', '/bin/bash');
      });

      act(() => {
        setScrollback('window-1', 3000);
      });

      expect(getScrollback('window-1')).toBe(3000);
      expect(getShell('window-1')).toBe('/bin/bash');
    });
  });

  describe('setShell', () => {
    it('should set shell value for a window', () => {
      const { setShell, getShell } = useTerminalStore.getState();

      act(() => {
        setShell('window-1', '/bin/bash');
      });

      expect(getShell('window-1')).toBe('/bin/bash');
    });

    it('should preserve existing scrollback when setting shell', () => {
      const { setScrollback, setShell, getScrollback, getShell } = useTerminalStore.getState();

      act(() => {
        setScrollback('window-1', 8000);
      });

      act(() => {
        setShell('window-1', '/bin/sh');
      });

      expect(getScrollback('window-1')).toBe(8000);
      expect(getShell('window-1')).toBe('/bin/sh');
    });
  });

  describe('multiple windows', () => {
    it('should maintain separate state for each window', () => {
      const { setScrollback, setShell, getScrollback, getShell } = useTerminalStore.getState();

      act(() => {
        setScrollback('window-1', 3000);
        setShell('window-1', '/bin/bash');
        setScrollback('window-2', 10000);
        setShell('window-2', '/bin/sh');
      });

      expect(getScrollback('window-1')).toBe(3000);
      expect(getShell('window-1')).toBe('/bin/bash');
      expect(getScrollback('window-2')).toBe(10000);
      expect(getShell('window-2')).toBe('/bin/sh');
    });

    it('should reset one window without affecting others', () => {
      const { setScrollback, setShell, reset, getScrollback, getShell } =
        useTerminalStore.getState();

      act(() => {
        setScrollback('window-1', 3000);
        setShell('window-1', '/bin/bash');
        setScrollback('window-2', 10000);
        setShell('window-2', '/bin/sh');
      });

      act(() => {
        reset('window-1');
      });

      expect(getScrollback('window-1')).toBe(5000);
      expect(getShell('window-1')).toBe('/bin/zsh');
      expect(getScrollback('window-2')).toBe(10000);
      expect(getShell('window-2')).toBe('/bin/sh');
    });
  });

  describe('reset', () => {
    it('should reset state to default values', () => {
      const { setScrollback, setShell, reset, getScrollback, getShell } =
        useTerminalStore.getState();

      act(() => {
        setScrollback('window-1', 10000);
        setShell('window-1', '/bin/bash');
      });

      expect(getScrollback('window-1')).toBe(10000);
      expect(getShell('window-1')).toBe('/bin/bash');

      act(() => {
        reset('window-1');
      });

      expect(getScrollback('window-1')).toBe(5000);
      expect(getShell('window-1')).toBe('/bin/zsh');
    });
  });
});
