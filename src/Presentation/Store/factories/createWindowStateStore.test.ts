import { describe, it, expect, beforeEach } from 'vitest';
import {
  createWindowStateStore,
  createDirtyStateStore,
  createWindowStateStoreWithDirty,
} from './createWindowStateStore';

describe('createWindowStateStore', () => {
  interface TestState {
    value: string;
    count: number;
  }

  const DEFAULT_STATE: TestState = { value: '', count: 0 };
  let store: ReturnType<typeof createWindowStateStore<TestState>>;

  beforeEach(() => {
    store = createWindowStateStore(DEFAULT_STATE);
    store.setState({ states: {} });
  });

  describe('getState', () => {
    it('should return default state for unknown window', () => {
      expect(store.getState().actions.getState('window-1')).toEqual(DEFAULT_STATE);
    });

    it('should return state for known window', () => {
      store.getState().actions.setState('window-1', { value: 'test' });
      expect(store.getState().actions.getState('window-1')).toEqual({ value: 'test', count: 0 });
    });
  });

  describe('setState', () => {
    it('should set state for a window', () => {
      store.getState().actions.setState('window-1', { value: 'hello', count: 5 });
      expect(store.getState().states['window-1']).toEqual({ value: 'hello', count: 5 });
    });

    it('should merge with existing state', () => {
      store.getState().actions.setState('window-1', { value: 'first' });
      store.getState().actions.setState('window-1', { count: 10 });
      expect(store.getState().states['window-1']).toEqual({ value: 'first', count: 10 });
    });

    it('should handle multiple windows independently', () => {
      store.getState().actions.setState('window-1', { value: 'one' });
      store.getState().actions.setState('window-2', { value: 'two' });
      expect(store.getState().actions.getState('window-1').value).toBe('one');
      expect(store.getState().actions.getState('window-2').value).toBe('two');
    });
  });

  describe('reset', () => {
    it('should reset window to default state', () => {
      store.getState().actions.setState('window-1', { value: 'changed', count: 99 });
      store.getState().actions.reset('window-1');
      expect(store.getState().actions.getState('window-1')).toEqual(DEFAULT_STATE);
    });

    it('should not affect other windows', () => {
      store.getState().actions.setState('window-1', { value: 'one' });
      store.getState().actions.setState('window-2', { value: 'two' });
      store.getState().actions.reset('window-1');
      expect(store.getState().actions.getState('window-1')).toEqual(DEFAULT_STATE);
      expect(store.getState().actions.getState('window-2').value).toBe('two');
    });
  });
});

describe('createDirtyStateStore', () => {
  let store: ReturnType<typeof createDirtyStateStore>;

  beforeEach(() => {
    store = createDirtyStateStore();
    store.setState({ states: {} });
  });

  describe('getIsDirty', () => {
    it('should return false by default', () => {
      expect(store.getState().getIsDirty('window-1')).toBe(false);
    });

    it('should return true after setIsDirty(true)', () => {
      store.getState().setIsDirty('window-1', true);
      expect(store.getState().getIsDirty('window-1')).toBe(true);
    });
  });

  describe('setIsDirty', () => {
    it('should not update state when value is the same', () => {
      store.getState().setIsDirty('window-1', true);
      const statesBefore = { ...store.getState().states };
      store.getState().setIsDirty('window-1', true);
      expect(store.getState().states).toEqual(statesBefore);
    });

    it('should update state when value changes', () => {
      store.getState().setIsDirty('window-1', false);
      store.getState().setIsDirty('window-1', true);
      expect(store.getState().states['window-1']?.isDirty).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset to default state', () => {
      store.getState().setIsDirty('window-1', true);
      store.getState().reset('window-1');
      expect(store.getState().getIsDirty('window-1')).toBe(false);
    });
  });
});

describe('createWindowStateStoreWithDirty', () => {
  interface TestState {
    isDirty: boolean;
    content: string;
  }

  const DEFAULT_STATE: TestState = { isDirty: false, content: '' };
  let store: ReturnType<typeof createWindowStateStoreWithDirty<TestState>>;

  beforeEach(() => {
    store = createWindowStateStoreWithDirty<TestState>({
      defaultState: DEFAULT_STATE,
      getDirtyValue: s => s.isDirty,
    });
    store.setState({ states: {} });
  });

  describe('getState', () => {
    it('should return default state for unknown window', () => {
      expect(store.getState().getState('window-1')).toEqual(DEFAULT_STATE);
    });
  });

  describe('setState', () => {
    it('should set state for a window', () => {
      store.getState().setState('window-1', { content: 'test' });
      expect(store.getState().states['window-1']?.content).toBe('test');
    });
  });

  describe('getIsDirty', () => {
    it('should return false by default', () => {
      expect(store.getState().getIsDirty('window-1')).toBe(false);
    });

    it('should return true when isDirty is set', () => {
      store.getState().setIsDirty('window-1', true);
      expect(store.getState().getIsDirty('window-1')).toBe(true);
    });
  });

  describe('setIsDirty', () => {
    it('should not update state when isDirty is the same', () => {
      store.getState().setIsDirty('window-1', true);
      const statesBefore = { ...store.getState().states };
      store.getState().setIsDirty('window-1', true);
      expect(store.getState().states).toEqual(statesBefore);
    });

    it('should preserve other state properties when setting isDirty', () => {
      store.getState().setState('window-1', { content: 'my content' });
      store.getState().setIsDirty('window-1', true);
      expect(store.getState().states['window-1']?.content).toBe('my content');
      expect(store.getState().states['window-1']?.isDirty).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset to default state', () => {
      store.getState().setState('window-1', { isDirty: true, content: 'test' });
      store.getState().reset('window-1');
      expect(store.getState().getState('window-1')).toEqual(DEFAULT_STATE);
    });
  });
});
