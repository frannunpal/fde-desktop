import { describe, it, expect } from 'vitest';
import { citiesReducer, initialCitiesState } from './citiesReducer';
import {
  SET_SEED,
  SET_VIEW_MODE,
  SET_TIME_OF_DAY,
  GENERATION_START,
  GENERATION_PROGRESS,
  GENERATION_DONE,
  GENERATION_ERROR,
  RESET_GENERATION,
  SELECT_BUILDING,
  HOVER_BUILDING,
} from './citiesActions';
import type { CitiesReduxState } from './types';

const dispatch = (state: CitiesReduxState, type: string, payload?: unknown) =>
  citiesReducer(state, { type, payload });

describe('citiesReducer', () => {
  describe('initialCitiesState', () => {
    it('should start with seed "default-city"', () => {
      expect(initialCitiesState.seed).toBe('default-city');
    });

    it('should start in idle generation status', () => {
      expect(initialCitiesState.generation.status).toBe('idle');
    });

    it('should start with empty buildings array', () => {
      expect(initialCitiesState.buildings).toHaveLength(0);
    });

    it('should start in 3d viewMode', () => {
      expect(initialCitiesState.viewMode).toBe('3d');
    });
  });

  describe('default case', () => {
    it('should return state unchanged for unknown action', () => {
      // Arrange & Act
      const next = citiesReducer(initialCitiesState, { type: 'UNKNOWN_ACTION' });

      // Assert
      expect(next).toBe(initialCitiesState);
    });

    it('should use initialCitiesState when state is undefined', () => {
      // Arrange & Act
      const next = citiesReducer(undefined, { type: 'NOOP' });

      // Assert
      expect(next.seed).toBe(initialCitiesState.seed);
    });
  });

  describe(SET_SEED, () => {
    it('should update seed', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SET_SEED, 'new-city');

      // Assert
      expect(next.seed).toBe('new-city');
    });

    it('should reset seedDerivedFromParams to false', () => {
      // Arrange
      const state = { ...initialCitiesState, seedDerivedFromParams: true };

      // Act
      const next = dispatch(state, SET_SEED, 'any-seed');

      // Assert
      expect(next.seedDerivedFromParams).toBe(false);
    });

    it('should not mutate other state fields', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SET_SEED, 'x');

      // Assert
      expect(next.viewMode).toBe(initialCitiesState.viewMode);
      expect(next.timeOfDay).toBe(initialCitiesState.timeOfDay);
    });
  });

  describe(SET_VIEW_MODE, () => {
    it('should update viewMode to 2d', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SET_VIEW_MODE, '2d');

      // Assert
      expect(next.viewMode).toBe('2d');
    });

    it('should update viewMode to 3d-sun', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SET_VIEW_MODE, '3d-sun');

      // Assert
      expect(next.viewMode).toBe('3d-sun');
    });
  });

  describe(SET_TIME_OF_DAY, () => {
    it('should update timeOfDay', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SET_TIME_OF_DAY, 18.5);

      // Assert
      expect(next.timeOfDay).toBe(18.5);
    });
  });

  describe(GENERATION_START, () => {
    it('should set status to "generating"', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, GENERATION_START);

      // Assert
      expect(next.generation.status).toBe('generating');
    });

    it('should reset progress to 0', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        generation: { ...initialCitiesState.generation, progress: 0.5 },
      };

      // Act
      const next = dispatch(state, GENERATION_START);

      // Assert
      expect(next.generation.progress).toBe(0);
    });

    it('should reset error to null', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        generation: { ...initialCitiesState.generation, error: 'prior error' },
      };

      // Act
      const next = dispatch(state, GENERATION_START);

      // Assert
      expect(next.generation.error).toBeNull();
    });
  });

  describe(GENERATION_PROGRESS, () => {
    it('should update phase and progress', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        generation: {
          status: 'generating' as const,
          phase: 'initializing',
          progress: 0,
          error: null,
        },
      };

      // Act
      const next = dispatch(state, GENERATION_PROGRESS, { phase: 'buildings', progress: 0.85 });

      // Assert
      expect(next.generation.phase).toBe('buildings');
      expect(next.generation.progress).toBe(0.85);
    });

    it('should keep existing status when updating progress', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        generation: {
          status: 'generating' as const,
          phase: 'initializing',
          progress: 0,
          error: null,
        },
      };

      // Act
      const next = dispatch(state, GENERATION_PROGRESS, { phase: 'coastline', progress: 0.2 });

      // Assert
      expect(next.generation.status).toBe('generating');
    });
  });

  describe(GENERATION_DONE, () => {
    it('should set status to "done"', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, GENERATION_DONE, {
        buildings: [],
        streetLights: [],
      });

      // Assert
      expect(next.generation.status).toBe('done');
    });

    it('should set progress to 1', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, GENERATION_DONE, {
        buildings: [],
        streetLights: [],
      });

      // Assert
      expect(next.generation.progress).toBe(1);
    });

    it('should store buildings from payload', () => {
      // Arrange
      const buildings = [{ id: 'b1' }, { id: 'b2' }];

      // Act
      const next = dispatch(initialCitiesState, GENERATION_DONE, { buildings, streetLights: [] });

      // Assert
      expect(next.buildings).toEqual(buildings);
    });

    it('should clear selected and hovered building', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        selectedBuildingId: 'b1',
        hoveredBuildingId: 'b2',
      };

      // Act
      const next = dispatch(state, GENERATION_DONE, { buildings: [], streetLights: [] });

      // Assert
      expect(next.selectedBuildingId).toBeNull();
      expect(next.hoveredBuildingId).toBeNull();
    });

    it('should add to generationHistory (max 20 entries)', () => {
      // Arrange — fill history with 20 entries
      const existingHistory = Array.from({ length: 20 }, (_, i) => ({
        seed: `city-${i}`,
        timestamp: i,
        derivedFromParams: false,
      }));
      const state = { ...initialCitiesState, seed: 'new-city', generationHistory: existingHistory };

      // Act
      const next = dispatch(state, GENERATION_DONE, { buildings: [], streetLights: [] });

      // Assert
      expect(next.generationHistory).toHaveLength(20);
      expect(next.generationHistory[0].seed).toBe('new-city');
    });

    it('should deduplicate by seed in history', () => {
      // Arrange
      const existingHistory = [
        { seed: 'same-city', timestamp: 1000, derivedFromParams: false },
        { seed: 'other-city', timestamp: 2000, derivedFromParams: false },
      ];
      const state = {
        ...initialCitiesState,
        seed: 'same-city',
        generationHistory: existingHistory,
      };

      // Act
      const next = dispatch(state, GENERATION_DONE, { buildings: [], streetLights: [] });

      // Assert — same-city deduped, so still 2 entries
      expect(next.generationHistory).toHaveLength(2);
      expect(next.generationHistory[0].seed).toBe('same-city');
    });
  });

  describe(GENERATION_ERROR, () => {
    it('should set status to "error"', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, GENERATION_ERROR, 'Worker crashed');

      // Assert
      expect(next.generation.status).toBe('error');
    });

    it('should store the error message', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, GENERATION_ERROR, 'Out of memory');

      // Assert
      expect(next.generation.error).toBe('Out of memory');
    });
  });

  describe(RESET_GENERATION, () => {
    it('should set status back to idle', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        generation: { status: 'done' as const, phase: 'complete', progress: 1, error: null },
      };

      // Act
      const next = dispatch(state, RESET_GENERATION);

      // Assert
      expect(next.generation.status).toBe('idle');
    });

    it('should clear buildings and streetLights', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        buildings: [{ id: 'b1' } as unknown as CitiesReduxState['buildings'][number]],
        streetLights: [{ x: 0, y: 0 }],
      };

      // Act
      const next = dispatch(state, RESET_GENERATION);

      // Assert
      expect(next.buildings).toHaveLength(0);
      expect(next.streetLights).toHaveLength(0);
    });

    it('should reset progress to 0', () => {
      // Arrange
      const state = {
        ...initialCitiesState,
        generation: { status: 'done' as const, phase: 'complete', progress: 1, error: null },
      };

      // Act
      const next = dispatch(state, RESET_GENERATION);

      // Assert
      expect(next.generation.progress).toBe(0);
    });
  });

  describe(SELECT_BUILDING, () => {
    it('should set selectedBuildingId', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SELECT_BUILDING, 'building-42');

      // Assert
      expect(next.selectedBuildingId).toBe('building-42');
    });

    it('should clear selectedBuildingId when null', () => {
      // Arrange
      const state = { ...initialCitiesState, selectedBuildingId: 'b1' };

      // Act
      const next = dispatch(state, SELECT_BUILDING, null);

      // Assert
      expect(next.selectedBuildingId).toBeNull();
    });
  });

  describe(HOVER_BUILDING, () => {
    it('should set hoveredBuildingId', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, HOVER_BUILDING, 'building-7');

      // Assert
      expect(next.hoveredBuildingId).toBe('building-7');
    });

    it('should clear hoveredBuildingId when null', () => {
      // Arrange
      const state = { ...initialCitiesState, hoveredBuildingId: 'b2' };

      // Act
      const next = dispatch(state, HOVER_BUILDING, null);

      // Assert
      expect(next.hoveredBuildingId).toBeNull();
    });
  });

  describe('immutability', () => {
    it('should return a new object reference on every state-changing action', () => {
      // Arrange & Act
      const next = dispatch(initialCitiesState, SET_SEED, 'immutable-test');

      // Assert
      expect(next).not.toBe(initialCitiesState);
    });

    it('should preserve unrelated fields across actions', () => {
      // Arrange
      const state = { ...initialCitiesState, timeOfDay: 22, viewMode: '2d' as const };

      // Act
      const next = dispatch(state, SELECT_BUILDING, 'b1');

      // Assert
      expect(next.timeOfDay).toBe(22);
      expect(next.viewMode).toBe('2d');
    });
  });
});
