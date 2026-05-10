import { describe, it, expect, vi } from 'vitest';
import { Vector2 } from 'three';
import { EulerIntegrator, RK4Integrator, createIntegrator } from './Integrator';
import type { TensorField } from './TensorField';
import { Tensor } from '../Entities/Tensor';

// ─── Mock TensorField ─────────────────────────────────────────────────────────

function makeMockField(majorDir: Vector2, onLandResult = true): TensorField {
  const tensor = new Tensor(1, [majorDir.x, majorDir.y]);
  return {
    samplePoint: vi.fn().mockReturnValue(tensor),
    onLand: vi.fn().mockReturnValue(onLandResult),
  } as unknown as TensorField;
}

// ─── EulerIntegrator ─────────────────────────────────────────────────────────

describe('EulerIntegrator', () => {
  describe('integrate()', () => {
    it('should return a vector scaled by dstep in the major direction', () => {
      // Arrange
      const dir = new Vector2(1, 0); // pointing right
      const field = makeMockField(dir);
      const integrator = new EulerIntegrator(field, { dstep: 2 });
      const point = new Vector2(0, 0);

      // Act
      const step = integrator.integrate(point, true);

      // Assert — should move right by dstep
      expect(step.x).toBeCloseTo(2, 5);
      expect(step.y).toBeCloseTo(0, 5);
    });

    it('should follow minor direction when major=false', () => {
      // Arrange — tensor with known minor eigenvector
      const majorDir = new Vector2(1, 0);
      const field = makeMockField(majorDir);
      const integrator = new EulerIntegrator(field, { dstep: 1 });

      // Act
      const stepMajor = integrator.integrate(new Vector2(0, 0), true);
      const stepMinor = integrator.integrate(new Vector2(0, 0), false);

      // Assert — minor ⊥ major
      expect(stepMajor.dot(stepMinor)).toBeCloseTo(0, 3);
    });

    it('should call samplePoint with the given point', () => {
      // Arrange
      const field = makeMockField(new Vector2(0, 1));
      const integrator = new EulerIntegrator(field, { dstep: 1 });
      const pt = new Vector2(3, 4);

      // Act
      integrator.integrate(pt, true);

      // Assert
      expect(field.samplePoint).toHaveBeenCalledWith(pt);
    });
  });

  describe('onLand()', () => {
    it('should delegate to field.onLand', () => {
      // Arrange
      const field = makeMockField(new Vector2(1, 0), true);
      const integrator = new EulerIntegrator(field, { dstep: 1 });
      const pt = new Vector2(5, 5);

      // Act
      const result = integrator.onLand(pt);

      // Assert
      expect(result).toBe(true);
      expect(field.onLand).toHaveBeenCalledWith(pt);
    });

    it('should return false when field reports off-land', () => {
      // Arrange
      const field = makeMockField(new Vector2(1, 0), false);
      const integrator = new EulerIntegrator(field, { dstep: 1 });

      // Act & Assert
      expect(integrator.onLand(new Vector2(0, 0))).toBe(false);
    });
  });
});

// ─── RK4Integrator ───────────────────────────────────────────────────────────

describe('RK4Integrator', () => {
  describe('integrate()', () => {
    it('should return a vector in the field direction', () => {
      // Arrange — uniform field pointing right
      const dir = new Vector2(1, 0);
      const field = makeMockField(dir);
      const integrator = new RK4Integrator(field, { dstep: 1 });

      // Act
      const step = integrator.integrate(new Vector2(0, 0), true);

      // Assert — for uniform field, RK4 ≈ Euler
      expect(step.x).toBeGreaterThan(0);
      expect(step.y).toBeCloseTo(0, 3);
    });

    it('should scale proportionally to dstep', () => {
      // Arrange
      const dir = new Vector2(1, 0);
      const fieldA = makeMockField(dir);
      const fieldB = makeMockField(dir);
      const a = new RK4Integrator(fieldA, { dstep: 1 });
      const b = new RK4Integrator(fieldB, { dstep: 2 });

      // Act
      const stepA = a.integrate(new Vector2(0, 0), true);
      const stepB = b.integrate(new Vector2(0, 0), true);

      // Assert — double dstep → double magnitude
      expect(stepB.length()).toBeCloseTo(stepA.length() * 2, 3);
    });

    it('should sample the field 4 times per integration step (k1-k4)', () => {
      // Arrange
      const field = makeMockField(new Vector2(1, 0));
      const integrator = new RK4Integrator(field, { dstep: 1 });

      // Act
      integrator.integrate(new Vector2(0, 0), true);

      // Assert — k1 at point, k2 at p2, k3 at p3, k4 at p4
      expect((field.samplePoint as ReturnType<typeof vi.fn>).mock.calls.length).toBe(4);
    });

    it('onLand should delegate to field', () => {
      // Arrange
      const field = makeMockField(new Vector2(0, 1), false);
      const integrator = new RK4Integrator(field, { dstep: 1 });

      // Act & Assert
      expect(integrator.onLand(new Vector2(0, 0))).toBe(false);
    });
  });
});

// ─── createIntegrator factory ─────────────────────────────────────────────────

describe('createIntegrator', () => {
  it('should create an EulerIntegrator by default', () => {
    // Arrange
    const field = makeMockField(new Vector2(1, 0));

    // Act
    const integrator = createIntegrator(field, { dstep: 1 });

    // Assert
    expect(integrator).toBeInstanceOf(EulerIntegrator);
  });

  it('should create an EulerIntegrator when type="euler"', () => {
    // Arrange
    const field = makeMockField(new Vector2(1, 0));

    // Act
    const integrator = createIntegrator(field, { dstep: 1 }, 'euler');

    // Assert
    expect(integrator).toBeInstanceOf(EulerIntegrator);
  });

  it('should create an RK4Integrator when type="rk4"', () => {
    // Arrange
    const field = makeMockField(new Vector2(1, 0));

    // Act
    const integrator = createIntegrator(field, { dstep: 1 }, 'rk4');

    // Assert
    expect(integrator).toBeInstanceOf(RK4Integrator);
  });

  it('euler and rk4 should produce similar results for uniform fields', () => {
    // Arrange
    const dir = new Vector2(0, 1);
    const eulerField = makeMockField(dir);
    const rk4Field = makeMockField(dir);
    const euler = createIntegrator(eulerField, { dstep: 1 }, 'euler');
    const rk4 = createIntegrator(rk4Field, { dstep: 1 }, 'rk4');

    // Act
    const eulerStep = euler.integrate(new Vector2(0, 0), true);
    const rk4Step = rk4.integrate(new Vector2(0, 0), true);

    // Assert — same direction
    expect(eulerStep.y / eulerStep.length()).toBeCloseTo(rk4Step.y / rk4Step.length(), 2);
  });
});
