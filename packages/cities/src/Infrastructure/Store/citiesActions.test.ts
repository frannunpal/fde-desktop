import { describe, it, expect } from 'vitest';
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
  setSeed,
  setViewMode,
  setTimeOfDay,
  generationStart,
  generationProgress,
  generationDone,
  generationError,
  resetGeneration,
  selectBuilding,
  hoverBuilding,
} from './citiesActions';

describe('citiesActions — action type constants', () => {
  it('should export the correct type strings', () => {
    expect(SET_SEED).toBe('cities/SET_SEED');
    expect(SET_VIEW_MODE).toBe('cities/SET_VIEW_MODE');
    expect(SET_TIME_OF_DAY).toBe('cities/SET_TIME_OF_DAY');
    expect(GENERATION_START).toBe('cities/GENERATION_START');
    expect(GENERATION_PROGRESS).toBe('cities/GENERATION_PROGRESS');
    expect(GENERATION_DONE).toBe('cities/GENERATION_DONE');
    expect(GENERATION_ERROR).toBe('cities/GENERATION_ERROR');
    expect(RESET_GENERATION).toBe('cities/RESET_GENERATION');
    expect(SELECT_BUILDING).toBe('cities/SELECT_BUILDING');
    expect(HOVER_BUILDING).toBe('cities/HOVER_BUILDING');
  });
});

describe('citiesActions — action creators', () => {
  describe('setSeed()', () => {
    it('should create a SET_SEED action with payload', () => {
      // Arrange & Act
      const action = setSeed('my-city');

      // Assert
      expect(action.type).toBe(SET_SEED);
      expect(action.payload).toBe('my-city');
    });
  });

  describe('setViewMode()', () => {
    it.each([['2d' as const], ['3d' as const], ['3d-sun' as const]])(
      'should set mode "%s"',
      mode => {
        // Arrange & Act
        const action = setViewMode(mode);

        // Assert
        expect(action.type).toBe(SET_VIEW_MODE);
        expect(action.payload).toBe(mode);
      },
    );
  });

  describe('setTimeOfDay()', () => {
    it('should create a SET_TIME_OF_DAY action', () => {
      // Arrange & Act
      const action = setTimeOfDay(14.5);

      // Assert
      expect(action.type).toBe(SET_TIME_OF_DAY);
      expect(action.payload).toBe(14.5);
    });
  });

  describe('generationStart()', () => {
    it('should create a GENERATION_START action with no payload', () => {
      // Arrange & Act
      const action = generationStart();

      // Assert
      expect(action.type).toBe(GENERATION_START);
      expect(action).not.toHaveProperty('payload');
    });
  });

  describe('generationProgress()', () => {
    it('should create a GENERATION_PROGRESS action with phase and progress', () => {
      // Arrange & Act
      const action = generationProgress('buildings', 0.85);

      // Assert
      expect(action.type).toBe(GENERATION_PROGRESS);
      expect(action.payload).toEqual({ phase: 'buildings', progress: 0.85 });
    });
  });

  describe('generationDone()', () => {
    it('should create a GENERATION_DONE action with buildings and lights', () => {
      // Arrange
      const buildings = [{ id: 'b1' }];
      const lights = [{ x: 0, y: 0 }];

      // Act
      const action = generationDone(buildings, lights);

      // Assert
      expect(action.type).toBe(GENERATION_DONE);
      expect(action.payload).toEqual({ buildings, streetLights: lights });
    });

    it('should accept empty arrays', () => {
      // Arrange & Act
      const action = generationDone([], []);

      // Assert
      expect(action.payload.buildings).toHaveLength(0);
      expect(action.payload.streetLights).toHaveLength(0);
    });
  });

  describe('generationError()', () => {
    it('should create a GENERATION_ERROR action with error message', () => {
      // Arrange & Act
      const action = generationError('Something went wrong');

      // Assert
      expect(action.type).toBe(GENERATION_ERROR);
      expect(action.payload).toBe('Something went wrong');
    });
  });

  describe('resetGeneration()', () => {
    it('should create a RESET_GENERATION action with no payload', () => {
      // Arrange & Act
      const action = resetGeneration();

      // Assert
      expect(action.type).toBe(RESET_GENERATION);
      expect(action).not.toHaveProperty('payload');
    });
  });

  describe('selectBuilding()', () => {
    it('should create a SELECT_BUILDING action with id', () => {
      // Arrange & Act
      const action = selectBuilding('building-42');

      // Assert
      expect(action.type).toBe(SELECT_BUILDING);
      expect(action.payload).toBe('building-42');
    });

    it('should accept null to deselect', () => {
      // Arrange & Act
      const action = selectBuilding(null);

      // Assert
      expect(action.payload).toBeNull();
    });
  });

  describe('hoverBuilding()', () => {
    it('should create a HOVER_BUILDING action with id', () => {
      // Arrange & Act
      const action = hoverBuilding('building-99');

      // Assert
      expect(action.type).toBe(HOVER_BUILDING);
      expect(action.payload).toBe('building-99');
    });

    it('should accept null to clear hover', () => {
      // Arrange & Act
      const action = hoverBuilding(null);

      // Assert
      expect(action.payload).toBeNull();
    });
  });
});
