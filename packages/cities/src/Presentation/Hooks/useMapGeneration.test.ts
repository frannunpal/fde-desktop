/**
 * useMapGeneration Hook Tests
 *
 * Tests hook logic with worker fallback and state management.
 * Note: These tests focus on store behavior and serialization.
 * React Testing Library tests would require more complex DOM setup.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import '../../test/setup'; // Import setup to configure localStorage mock

describe('useMapGeneration', () => {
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

    it('should have correct initial phase', () => {
      const state = useCitiesStore.getState();
      expect(state.generation.phase).toBe('initializing');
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

    it('should update status when setGenerationStatus is called', () => {
      const store = useCitiesStore.getState();
      store.setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');
    });

    it('should update phase when setGenerationPhase is called', () => {
      const store = useCitiesStore.getState();
      store.setGenerationPhase('tensor-field', 0.1);
      expect(useCitiesStore.getState().generation.phase).toBe('tensor-field');
      expect(useCitiesStore.getState().generation.progress).toBe(0.1);
    });

    it('should set error when setGenerationError is called', () => {
      const store = useCitiesStore.getState();
      store.setGenerationError('Test error');
      expect(useCitiesStore.getState().generation.status).toBe('error');
      expect(useCitiesStore.getState().generation.error).toBe('Test error');
    });

    it('should reset to idle when resetGeneration is called', () => {
      const store = useCitiesStore.getState();
      store.setGenerationStatus('generating');
      store.setGenerationPhase('roads', 0.5);

      store.resetGeneration();

      expect(useCitiesStore.getState().generation.status).toBe('idle');
      expect(useCitiesStore.getState().generation.progress).toBe(0);
    });

    it('should track all generation phases', () => {
      const store = useCitiesStore.getState();
      const phases: Array<{ phase: string; progress: number }> = [];

      // Simulate generation progress
      const testPhases = [
        { phase: 'tensor-field', progress: 0.1 },
        { phase: 'coastline', progress: 0.2 },
        { phase: 'river', progress: 0.25 },
        { phase: 'main-roads', progress: 0.4 },
        { phase: 'major-roads', progress: 0.5 },
        { phase: 'minor-roads', progress: 0.6 },
        { phase: 'intersections', progress: 0.65 },
        { phase: 'blocks', progress: 0.7 },
        { phase: 'shrink', progress: 0.75 },
        { phase: 'divide', progress: 0.8 },
        { phase: 'buildings', progress: 0.85 },
        { phase: 'attributes', progress: 0.95 },
        { phase: 'complete', progress: 1.0 },
      ];

      for (const { phase, progress } of testPhases) {
        store.setGenerationPhase(phase as never, progress);
        phases.push({
          phase: useCitiesStore.getState().generation.phase,
          progress: useCitiesStore.getState().generation.progress,
        });
      }

      // Verify all phases were tracked
      expect(phases).toHaveLength(testPhases.length);
      expect(phases[0].phase).toBe('tensor-field');
      expect(phases[phases.length - 1].phase).toBe('complete');
      expect(phases[phases.length - 1].progress).toBe(1.0);
    });
  });

  describe('state transitions', () => {
    it('should transition from idle to generating', () => {
      const store = useCitiesStore.getState();
      expect(store.generation.status).toBe('idle');

      store.setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');
    });

    it('should transition from generating to done', () => {
      const store = useCitiesStore.getState();
      store.setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');

      // Simulate completion - setGenerationDone resets state
      store.setGenerationDone(
        {
          roads: { main: [], major: [], minor: [] },
          coastline: [],
          seaPolygon: [],
          riverPolygon: [],
          coastlineRoads: [],
          secondaryRiver: [],
          parks: [],
        },
        [],
        null,
      );

      expect(useCitiesStore.getState().generation.status).toBe('done');
    });

    it('should transition from generating to error', () => {
      const store = useCitiesStore.getState();
      store.setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');

      store.setGenerationError('Something went wrong');

      expect(useCitiesStore.getState().generation.status).toBe('error');
      expect(useCitiesStore.getState().generation.error).toBe('Something went wrong');
    });

    it('should transition from done to generating (restart)', () => {
      const store = useCitiesStore.getState();
      store.setGenerationStatus('done');
      expect(useCitiesStore.getState().generation.status).toBe('done');

      store.setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');
    });
  });

  describe('building storage', () => {
    it('should store generated buildings', () => {
      const store = useCitiesStore.getState();

      const mockBuildings = [
        {
          id: 'building-1',
          footprint: [],
          height: 50,
          roofType: 'flat' as const,
          attributes: {
            residents: 100,
            manager: 'John Doe',
            ipAddress: '10.0.0.1',
            securityLevel: 'medium' as const,
            buildingCode: 'RES-001',
            neighborhoodId: 'downtown',
          },
        },
        {
          id: 'building-2',
          footprint: [],
          height: 30,
          roofType: 'gabled' as const,
          attributes: {
            residents: 50,
            manager: 'Jane Smith',
            ipAddress: '10.0.0.2',
            securityLevel: 'low' as const,
            buildingCode: 'RES-002',
            neighborhoodId: 'suburban',
          },
        },
      ];

      store.setGenerationDone(
        {
          roads: { main: [], major: [], minor: [] },
          coastline: [],
          seaPolygon: [],
          riverPolygon: [],
          coastlineRoads: [],
          secondaryRiver: [],
          parks: [],
        },
        mockBuildings,
        null,
      );

      expect(useCitiesStore.getState().buildings).toHaveLength(2);
      expect(useCitiesStore.getState().buildings[0].id).toBe('building-1');
      expect(useCitiesStore.getState().buildings[1].height).toBe(30);
    });
  });
});
