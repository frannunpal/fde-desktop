// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { useNotesStore } from './notesStore';

describe('notesStore', () => {
  beforeEach(() => {
    useNotesStore.setState({ states: {} });
  });

  describe('getIsDirty', () => {
    it('should return false by default', () => {
      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(false);
    });

    it('should return true after setIsDirty(true)', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(true);
    });

    it('should return false for different windowId', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      expect(useNotesStore.getState().getIsDirty('window-2')).toBe(false);
    });
  });

  describe('setIsDirty', () => {
    it('should set isDirty to true', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      expect(useNotesStore.getState().states['window-1']?.isDirty).toBe(true);
    });

    it('should set isDirty to false', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      useNotesStore.getState().setIsDirty('window-1', false);
      expect(useNotesStore.getState().states['window-1']?.isDirty).toBe(false);
    });

    it('should NOT update state when value is the same (transition only)', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      const statesBefore = { ...useNotesStore.getState().states };

      useNotesStore.getState().setIsDirty('window-1', true);

      expect(useNotesStore.getState().states).toEqual(statesBefore);
    });

    it('should update state when value changes', () => {
      useNotesStore.getState().setIsDirty('window-1', false);

      useNotesStore.getState().setIsDirty('window-1', true);
      expect(useNotesStore.getState().states['window-1']?.isDirty).toBe(true);
    });

    it('should handle multiple windows independently', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      useNotesStore.getState().setIsDirty('window-2', false);

      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(true);
      expect(useNotesStore.getState().getIsDirty('window-2')).toBe(false);

      useNotesStore.getState().setIsDirty('window-2', true);

      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(true);
      expect(useNotesStore.getState().getIsDirty('window-2')).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset state to default values', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(true);

      useNotesStore.getState().reset('window-1');

      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(false);
    });

    it('should not affect other windows', () => {
      useNotesStore.getState().setIsDirty('window-1', true);
      useNotesStore.getState().setIsDirty('window-2', true);

      useNotesStore.getState().reset('window-1');

      expect(useNotesStore.getState().getIsDirty('window-1')).toBe(false);
      expect(useNotesStore.getState().getIsDirty('window-2')).toBe(true);
    });
  });
});
