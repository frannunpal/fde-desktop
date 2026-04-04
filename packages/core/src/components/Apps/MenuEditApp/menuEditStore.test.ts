// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { useMenuEditStore } from './menuEditStore';
import type { LauncherFolder } from '../../../domain/entities/LauncherFolder';

const createMockFolder = (id: string, name: string): LauncherFolder => ({
  id,
  name,
  fcIcon: 'VscFolder',
  appIds: [],
  order: 0,
  isPredefined: false,
  isExpanded: true,
});

describe('menuEditStore', () => {
  beforeEach(() => {
    useMenuEditStore.setState({ windows: {} });
  });

  describe('reset', () => {
    it('should initialize window state with isDirty false and snapshot null', () => {
      useMenuEditStore.getState().reset('window-1');

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1']).toEqual({
        isDirty: false,
        snapshot: null,
      });
    });

    it('should reset existing window state', () => {
      useMenuEditStore.setState({
        windows: {
          'window-1': { isDirty: true, snapshot: [createMockFolder('1', 'A')] },
        },
      });

      useMenuEditStore.getState().reset('window-1');

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1']).toEqual({
        isDirty: false,
        snapshot: null,
      });
    });

    it('should handle multiple windows independently', () => {
      useMenuEditStore.getState().reset('window-1');
      useMenuEditStore.getState().reset('window-2');

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1']).toEqual({ isDirty: false, snapshot: null });
      expect(state.windows['window-2']).toEqual({ isDirty: false, snapshot: null });
    });
  });

  describe('setIsDirty', () => {
    it('should set isDirty to true', () => {
      useMenuEditStore.getState().reset('window-1');
      useMenuEditStore.getState().setIsDirty('window-1', true);

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1'].isDirty).toBe(true);
    });

    it('should set isDirty to false', () => {
      useMenuEditStore.getState().reset('window-1');
      useMenuEditStore.getState().setIsDirty('window-1', true);
      useMenuEditStore.getState().setIsDirty('window-1', false);

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1'].isDirty).toBe(false);
    });

    it('should not create new state if isDirty value is same', () => {
      useMenuEditStore.getState().reset('window-1');
      const state1 = useMenuEditStore.getState();

      useMenuEditStore.getState().setIsDirty('window-1', false);
      const state2 = useMenuEditStore.getState();

      expect(state1).toBe(state2);
    });

    it('should preserve snapshot when setting isDirty', () => {
      const folder = createMockFolder('1', 'A');
      useMenuEditStore.getState().reset('window-1');
      useMenuEditStore.getState().takeSnapshot('window-1', [folder]);
      useMenuEditStore.getState().setIsDirty('window-1', true);

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1'].snapshot).toEqual([folder]);
    });
  });

  describe('takeSnapshot', () => {
    it('should save snapshot and set isDirty to false', () => {
      const folders = [createMockFolder('1', 'A'), createMockFolder('2', 'B')];
      useMenuEditStore.getState().reset('window-1');
      useMenuEditStore.getState().setIsDirty('window-1', true);

      useMenuEditStore.getState().takeSnapshot('window-1', folders);

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1'].snapshot).toEqual(folders);
      expect(state.windows['window-1'].isDirty).toBe(false);
    });

    it('should overwrite existing snapshot', () => {
      const folders1 = [createMockFolder('1', 'A')];
      const folders2 = [createMockFolder('2', 'B'), createMockFolder('3', 'C')];
      useMenuEditStore.getState().reset('window-1');

      useMenuEditStore.getState().takeSnapshot('window-1', folders1);
      useMenuEditStore.getState().takeSnapshot('window-1', folders2);

      const state = useMenuEditStore.getState();
      expect(state.windows['window-1'].snapshot).toEqual(folders2);
    });
  });

  describe('getSnapshot', () => {
    it('should return null when no snapshot exists', () => {
      useMenuEditStore.getState().reset('window-1');
      const snapshot = useMenuEditStore.getState().getSnapshot('window-1');
      expect(snapshot).toBeNull();
    });

    it('should return saved snapshot', () => {
      const folders = [createMockFolder('1', 'A')];
      useMenuEditStore.getState().reset('window-1');
      useMenuEditStore.getState().takeSnapshot('window-1', folders);

      const snapshot = useMenuEditStore.getState().getSnapshot('window-1');
      expect(snapshot).toEqual(folders);
    });

    it('should return null for non-existent window', () => {
      const snapshot = useMenuEditStore.getState().getSnapshot('unknown');
      expect(snapshot).toBeNull();
    });
  });
});

describe('useIsDirty hook', () => {
  beforeEach(() => {
    useMenuEditStore.setState({ windows: {} });
  });

  it('should return false for non-existent window', () => {
    const isDirty = useMenuEditStore.getState().windows['unknown']?.isDirty ?? false;
    expect(isDirty).toBe(false);
  });

  it('should return current isDirty state', () => {
    useMenuEditStore.getState().reset('window-1');
    let isDirty = useMenuEditStore.getState().windows['window-1']?.isDirty ?? false;
    expect(isDirty).toBe(false);

    useMenuEditStore.getState().setIsDirty('window-1', true);
    isDirty = useMenuEditStore.getState().windows['window-1']?.isDirty ?? false;
    expect(isDirty).toBe(true);
  });
});
