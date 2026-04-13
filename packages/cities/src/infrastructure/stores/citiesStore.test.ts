/**
 * Cities Store Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useCitiesStore } from './citiesStore';

describe('citiesStore', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  describe('initial state', () => {
    it('should have default values', () => {
      const state = useCitiesStore.getState();

      expect(state.seed).toBe('default-city');
      expect(state.viewMode).toBe('2d');
      expect(state.colorSchemeId).toBe('default');
      expect(state.generation.status).toBe('idle');
      expect(state.mapData).toBeNull();
      expect(state.buildings).toEqual([]);
      expect(state.tensorField).toBeNull();
    });
  });

  describe('persisted state setters', () => {
    it('should set seed', () => {
      useCitiesStore.getState().setSeed('test-city');
      expect(useCitiesStore.getState().seed).toBe('test-city');
    });

    it('should set view mode', () => {
      useCitiesStore.getState().setViewMode('3d');
      expect(useCitiesStore.getState().viewMode).toBe('3d');
    });

    it('should set color scheme', () => {
      useCitiesStore.getState().setColorSchemeId('apple');
      expect(useCitiesStore.getState().colorSchemeId).toBe('apple');
    });

    it('should set debug options', () => {
      useCitiesStore.getState().setDebugShowTensors(false);
      useCitiesStore.getState().setDebugShowCenters(false);
      useCitiesStore.getState().setDebugShowGridLines(true);

      const state = useCitiesStore.getState();
      expect(state.debugShowTensors).toBe(false);
      expect(state.debugShowCenters).toBe(false);
      expect(state.debugShowGridLines).toBe(true);
    });
  });

  describe('generation state setters', () => {
    it('should set generation status', () => {
      useCitiesStore.getState().setGenerationStatus('generating');
      expect(useCitiesStore.getState().generation.status).toBe('generating');
    });

    it('should set generation phase', () => {
      useCitiesStore.getState().setGenerationPhase('tensor-field', 0.1);
      const gen = useCitiesStore.getState().generation;

      expect(gen.phase).toBe('tensor-field');
      expect(gen.progress).toBe(0.1);
    });

    it('should set generation error', () => {
      useCitiesStore.getState().setGenerationError('Test error');
      const gen = useCitiesStore.getState().generation;

      expect(gen.status).toBe('error');
      expect(gen.error).toBe('Test error');
    });

    it('should reset generation', () => {
      useCitiesStore.getState().setGenerationStatus('generating');
      useCitiesStore.getState().resetGeneration();

      const gen = useCitiesStore.getState().generation;
      expect(gen.status).toBe('idle');
    });

    it('should set generation done with tensorField', () => {
      const mockMapData = {
        roads: { main: [], major: [], minor: [] },
        coastline: [],
        seaPolygon: [],
        riverPolygon: [],
        parks: [],
      };
      const mockBuildings: any[] = [
        { id: 'b1', footprint: [], height: 10, roofType: 'flat', attributes: {} },
      ];
      const mockTensorField = {} as any; // Mock tensor field

      useCitiesStore.getState().setGenerationDone(mockMapData, mockBuildings, mockTensorField);

      const state = useCitiesStore.getState();
      expect(state.generation.status).toBe('done');
      expect(state.mapData).toBe(mockMapData);
      expect(state.buildings).toBe(mockBuildings);
      expect(state.tensorField).toBe(mockTensorField);
    });
  });

  describe('building selection', () => {
    it('should select building', () => {
      useCitiesStore.getState().selectBuilding('b1');
      expect(useCitiesStore.getState().selectedBuildingId).toBe('b1');
    });

    it('should hover building', () => {
      useCitiesStore.getState().hoverBuilding('b2');
      expect(useCitiesStore.getState().hoveredBuildingId).toBe('b2');
    });

    it('should clear selection', () => {
      useCitiesStore.getState().selectBuilding('b1');
      useCitiesStore.getState().selectBuilding(null);
      expect(useCitiesStore.getState().selectedBuildingId).toBeNull();
    });
  });

  describe('reset', () => {
    it('should reset all state', () => {
      useCitiesStore.getState().setSeed('modified');
      useCitiesStore.getState().setViewMode('debug');
      useCitiesStore.getState().setGenerationStatus('generating');
      useCitiesStore.getState().selectBuilding('b1');

      useCitiesStore.getState().reset();

      const state = useCitiesStore.getState();
      expect(state.seed).toBe('default-city');
      expect(state.viewMode).toBe('2d');
      expect(state.generation.status).toBe('idle');
      expect(state.selectedBuildingId).toBeNull();
    });
  });
});
