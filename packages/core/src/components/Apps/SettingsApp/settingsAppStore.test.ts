// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsAppStore } from './settingsAppStore';

describe('settingsAppStore', () => {
  beforeEach(() => {
    useSettingsAppStore.setState({ states: {} });
  });

  describe('getIsDirty', () => {
    it('should return false by default', () => {
      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(false);
    });

    it('should return true after setIsDirty(true)', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(true);
    });

    it('should return false for different windowId', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      expect(useSettingsAppStore.getState().getIsDirty('window-2')).toBe(false);
    });
  });

  describe('setIsDirty', () => {
    it('should set isDirty to true', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      expect(useSettingsAppStore.getState().states['window-1']?.isDirty).toBe(true);
    });

    it('should set isDirty to false', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      useSettingsAppStore.getState().setIsDirty('window-1', false);
      expect(useSettingsAppStore.getState().states['window-1']?.isDirty).toBe(false);
    });

    it('should NOT update state when value is the same (transition only)', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      const statesBefore = { ...useSettingsAppStore.getState().states };

      useSettingsAppStore.getState().setIsDirty('window-1', true);

      expect(useSettingsAppStore.getState().states).toEqual(statesBefore);
    });

    it('should update state when value changes', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', false);

      useSettingsAppStore.getState().setIsDirty('window-1', true);
      expect(useSettingsAppStore.getState().states['window-1']?.isDirty).toBe(true);
    });

    it('should handle multiple windows independently', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      useSettingsAppStore.getState().setIsDirty('window-2', false);

      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(true);
      expect(useSettingsAppStore.getState().getIsDirty('window-2')).toBe(false);

      useSettingsAppStore.getState().setIsDirty('window-2', true);

      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(true);
      expect(useSettingsAppStore.getState().getIsDirty('window-2')).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset state to default values', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(true);

      useSettingsAppStore.getState().reset('window-1');

      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(false);
    });

    it('should not affect other windows', () => {
      useSettingsAppStore.getState().setIsDirty('window-1', true);
      useSettingsAppStore.getState().setIsDirty('window-2', true);

      useSettingsAppStore.getState().reset('window-1');

      expect(useSettingsAppStore.getState().getIsDirty('window-1')).toBe(false);
      expect(useSettingsAppStore.getState().getIsDirty('window-2')).toBe(true);
    });
  });
});
