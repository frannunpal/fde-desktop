/**
 * useMapGeneration Hook Tests
 *
 * Main-thread generation with yieldToMain() for UI responsiveness.
 * These tests focus on hook logic and state management.
 */

import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { useCitiesStore } from '../../infrastructure/stores/citiesStore';
import { setupDomEnvironment } from '../../test-utils/dom-mock';

describe('useMapGeneration', () => {
  beforeAll(() => {
    setupDomEnvironment();
  });

  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  describe('initial state', () => {
    it('should return idle status initially', () => {
      const state = useCitiesStore.getState();
      expect(state.generation.status).toBe('idle');
      expect(state.generation.progress).toBe(0);
      expect(state.generation.error).toBeNull();
    });
  });

  describe('store functions', () => {
    it('should have setGenerationStatus function in store', () => {
      expect(typeof useCitiesStore.getState().setGenerationStatus).toBe('function');
    });

    it('should have setGenerationPhase function in store', () => {
      expect(typeof useCitiesStore.getState().setGenerationPhase).toBe('function');
    });

    it('should have setGenerationError function in store', () => {
      expect(typeof useCitiesStore.getState().setGenerationError).toBe('function');
    });

    it('should have resetGeneration function in store', () => {
      expect(typeof useCitiesStore.getState().resetGeneration).toBe('function');
    });

    it('should have setGenerationDone function in store', () => {
      expect(typeof useCitiesStore.getState().setGenerationDone).toBe('function');
    });
  });

  describe('cancel', () => {
    it('should not error when cancelling idle generation', () => {
      useCitiesStore.getState().resetGeneration();
      expect(useCitiesStore.getState().generation.status).toBe('idle');
    });
  });
});
