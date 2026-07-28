import { describe, it, expect, vi } from 'vitest';
import { Vector2 } from 'three';
import { WaterGenerator, type WaterParams } from './WaterGenerator';
import type { TensorField } from './TensorField';
import type { FieldIntegrator } from './Integrator';
import { Tensor } from '../Entities/Tensor';

// jsts is not available in jsdom — mock PolygonUtil to avoid geometry errors
vi.mock('./PolygonUtil', () => ({
  PolygonUtil: {
    lineRectanglePolygonIntersection: vi.fn().mockReturnValue([]),
    insidePolygon: vi.fn().mockReturnValue(false),
    resizeGeometry: vi.fn().mockImplementation((line: Vector2[]) => line),
    simplify: vi.fn().mockImplementation((line: Vector2[]) => line),
  },
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeMockTensorField(): TensorField {
  const tensor = new Tensor(1, [1, 0]);
  return {
    samplePoint: vi.fn().mockReturnValue(tensor),
    onLand: vi.fn().mockReturnValue(true),
    enableGlobalNoise: vi.fn(),
    disableGlobalNoise: vi.fn(),
    sea: [],
    river: [],
    parks: [],
  } as unknown as TensorField;
}

function makeMockIntegrator(step = new Vector2(0.5, 0)): FieldIntegrator {
  return {
    integrate: vi.fn().mockReturnValue(step),
    onLand: vi.fn().mockReturnValue(true),
  } as unknown as FieldIntegrator;
}

const BASE_PARAMS: WaterParams = {
  dsep: 10,
  dtest: 5,
  dstep: 1,
  dcirclejoin: 5,
  dlookahead: 10,
  joinangle: 0.1,
  pathIterations: 10,
  seedTries: 5,
  simplifyTolerance: 0.5,
  collideEarly: 0,
  coastNoise: { noiseEnabled: false, noiseSize: 200, noiseAngle: 30 },
  riverNoise: { noiseEnabled: false, noiseSize: 100, noiseAngle: 45 },
  riverBankSize: 5,
  riverSize: 3,
};

const ORIGIN = new Vector2(0, 0);
const WORLD = new Vector2(100, 100);

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('WaterGenerator', () => {
  describe('constructor + initial getters', () => {
    it('should start with empty coastline', () => {
      // Arrange & Act
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        BASE_PARAMS,
        makeMockTensorField(),
      );

      // Assert
      expect(gen.coastline).toEqual([]);
    });

    it('should start with empty seaPolygon', () => {
      // Arrange & Act
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        BASE_PARAMS,
        makeMockTensorField(),
      );

      // Assert
      expect(gen.seaPolygon).toEqual([]);
    });

    it('should start with empty riverPolygon', () => {
      // Arrange & Act
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        BASE_PARAMS,
        makeMockTensorField(),
      );

      // Assert
      expect(gen.riverPolygon).toEqual([]);
    });

    it('should start with empty riverSecondaryRoad', () => {
      // Arrange & Act
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        BASE_PARAMS,
        makeMockTensorField(),
      );

      // Assert
      expect(gen.riverSecondaryRoad).toEqual([]);
    });
  });

  describe('createCoast()', () => {
    it('should call enableGlobalNoise when coastNoise is enabled', () => {
      // Arrange
      const field = makeMockTensorField();
      const params: WaterParams = {
        ...BASE_PARAMS,
        coastNoise: { noiseEnabled: true, noiseSize: 200, noiseAngle: 30 },
      };
      const gen = new WaterGenerator(makeMockIntegrator(), ORIGIN, WORLD, params, field);

      // Act
      gen.createCoast();

      // Assert
      expect(field.enableGlobalNoise).toHaveBeenCalledWith(30, 200);
      expect(field.disableGlobalNoise).toHaveBeenCalled();
    });

    it('should NOT call enableGlobalNoise when coastNoise is disabled', () => {
      // Arrange
      const field = makeMockTensorField();
      const gen = new WaterGenerator(makeMockIntegrator(), ORIGIN, WORLD, BASE_PARAMS, field);

      // Act
      gen.createCoast();

      // Assert
      expect(field.enableGlobalNoise).not.toHaveBeenCalled();
      expect(field.disableGlobalNoise).toHaveBeenCalled();
    });

    it('should not throw even when no valid coastline is found', () => {
      // Arrange — integrator returns zero-length steps, ensuring no edge-crossing
      const integrator = makeMockIntegrator(new Vector2(0, 0));
      const gen = new WaterGenerator(integrator, ORIGIN, WORLD, BASE_PARAMS, makeMockTensorField());

      // Act & Assert
      expect(() => gen.createCoast()).not.toThrow();
    });
  });

  describe('createRiver()', () => {
    it('should call enableGlobalNoise when riverNoise is enabled', () => {
      // Arrange
      const field = makeMockTensorField();
      const params: WaterParams = {
        ...BASE_PARAMS,
        riverNoise: { noiseEnabled: true, noiseSize: 100, noiseAngle: 45 },
      };
      const gen = new WaterGenerator(makeMockIntegrator(), ORIGIN, WORLD, params, field);

      // Act
      gen.createRiver();

      // Assert
      expect(field.enableGlobalNoise).toHaveBeenCalledWith(45, 100);
      expect(field.disableGlobalNoise).toHaveBeenCalled();
    });

    it('should NOT call enableGlobalNoise when riverNoise is disabled', () => {
      // Arrange
      const field = makeMockTensorField();
      const gen = new WaterGenerator(makeMockIntegrator(), ORIGIN, WORLD, BASE_PARAMS, field);

      // Act
      gen.createRiver();

      // Assert
      expect(field.enableGlobalNoise).not.toHaveBeenCalled();
    });

    it('should restore tensorField.sea after river creation', () => {
      // Arrange
      const field = makeMockTensorField();
      const originalSea = [new Vector2(0, 0), new Vector2(10, 0)];
      field.sea = originalSea;
      const gen = new WaterGenerator(makeMockIntegrator(), ORIGIN, WORLD, BASE_PARAMS, field);

      // Act
      gen.createRiver();

      // Assert — sea is restored (either original or []  — not undefined)
      expect(field.sea).toBeDefined();
    });

    it('should not throw even when no valid river is found', () => {
      // Arrange
      const integrator = makeMockIntegrator(new Vector2(0, 0));
      const gen = new WaterGenerator(integrator, ORIGIN, WORLD, BASE_PARAMS, makeMockTensorField());

      // Act & Assert
      expect(() => gen.createRiver()).not.toThrow();
    });
  });

  describe('WaterParams interface', () => {
    it('should accept all required noise and size fields', () => {
      // Arrange
      const params: WaterParams = {
        ...BASE_PARAMS,
        coastNoise: { noiseEnabled: true, noiseSize: 500, noiseAngle: 60 },
        riverNoise: { noiseEnabled: false, noiseSize: 50, noiseAngle: 0 },
        riverBankSize: 20,
        riverSize: 10,
      };

      // Act & Assert — structural test
      expect(params.coastNoise.noiseEnabled).toBe(true);
      expect(params.riverBankSize).toBe(20);
    });
  });

  describe('NaN/Infinity guards', () => {
    it('complexifyStreamline strips NaN vertices and returns a valid (shorter) streamline', () => {
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        { ...BASE_PARAMS, dstep: 2 },
        makeMockTensorField(),
      );

      // A streamline with a NaN vertex in the middle
      const input = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(NaN, NaN),
        new Vector2(20, 0),
        new Vector2(30, 0),
      ];

      const result = (gen as any).complexifyStreamline(input);

      // Must not throw; should contain only valid (finite) points
      expect(result.length).toBeGreaterThan(0);
      for (const v of result) {
        expect(isFinite(v.x)).toBe(true);
        expect(isFinite(v.y)).toBe(true);
      }
    });

    it('complexifyStreamline returns empty when ALL vertices are NaN', () => {
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        BASE_PARAMS,
        makeMockTensorField(),
      );

      const input = [new Vector2(NaN, NaN), new Vector2(NaN, NaN)];
      const result = (gen as any).complexifyStreamline(input);

      expect(result).toEqual([]);
    });

    it('complexifyStreamlineRecursive returns empty for NaN endpoints (no infinite loop)', () => {
      const gen = new WaterGenerator(
        makeMockIntegrator(),
        ORIGIN,
        WORLD,
        BASE_PARAMS,
        makeMockTensorField(),
      );

      const result = (gen as any).complexifyStreamlineRecursive(
        new Vector2(NaN, NaN),
        new Vector2(10, 0),
      );

      expect(result).toEqual([]);
    });
  });
});
