/**
 * Integrator - Field integration methods for streamline tracing
 *
 * Used to trace streamlines through tensor fields.
 * RK4 is more accurate but slower than Euler.
 *
 * @see MapGenerator/src/ts/impl/integrator.ts
 */

import { Vector2 } from 'three';
import type { TensorField } from './TensorField';

/**
 * Parameters for streamline integration
 */
export interface IntegratorParams {
  /** Step size for integration */
  dstep: number;
}

/**
 * Abstract field integrator
 */
export abstract class FieldIntegrator {
  protected field: TensorField;
  constructor(field: TensorField) {
    this.field = field;
  }

  /**
   * Integrate one step from a point
   * @param point - Current position
   * @param major - Follow major (true) or minor (false) eigenvector
   * @returns Step vector to add to current position
   */
  abstract integrate(point: Vector2, major: boolean): Vector2;

  /**
   * Sample the field vector at a point
   */
  protected sampleFieldVector(point: Vector2, major: boolean): Vector2 {
    const tensor = this.field.samplePoint(point);
    return major ? tensor.getMajor() : tensor.getMinor();
  }

  /**
   * Check if point is on land
   */
  onLand(point: Vector2): boolean {
    return this.field.onLand(point);
  }
}

/**
 * Euler integration (first-order)
 * Simple but less accurate for curved fields
 */
export class EulerIntegrator extends FieldIntegrator {
  private params: IntegratorParams;
  constructor(field: TensorField, params: IntegratorParams) {
    super(field);
    this.params = params;
  }

  /**
   * Euler step: sample direction and scale by step size
   */
  integrate(point: Vector2, major: boolean): Vector2 {
    const direction = this.sampleFieldVector(point, major);
    return direction.multiplyScalar(this.params.dstep);
  }
}

/**
 * RK4 integration (fourth-order Runge-Kutta)
 * More accurate for curved fields
 */
export class RK4Integrator extends FieldIntegrator {
  private params: IntegratorParams;
  constructor(field: TensorField, params: IntegratorParams) {
    super(field);
    this.params = params;
  }

  /**
   * RK4 step: weighted average of 4 samples
   *
   * k1 = f(x, y)
   * k2 = f(x + h/2, y + k1*h/2)
   * k3 = f(x + h/2, y + k2*h/2)
   * k4 = f(x + h, y + k3*h)
   * result = (k1 + 2*k2 + 2*k3 + k4) * h/6
   */
  integrate(point: Vector2, major: boolean): Vector2 {
    const h = this.params.dstep;

    // k1 at current point
    const k1 = this.sampleFieldVector(point, major);

    // k2 at midpoint using k1
    const p2 = point.clone().addScaledVector(k1, h / 2);
    const k2 = this.sampleFieldVector(p2, major);

    // k3 at midpoint using k2
    const p3 = point.clone().addScaledVector(k2, h / 2);
    const k3 = this.sampleFieldVector(p3, major);

    // k4 at end using k3
    const p4 = point.clone().addScaledVector(k3, h);
    const k4 = this.sampleFieldVector(p4, major);

    // Weighted average: (k1 + 2*k2 + 2*k3 + k4) * h/6
    const result = new Vector2();

    // k1 term
    result.add(k1);

    // 2*k2 term
    result.addScaledVector(k2, 2);

    // 2*k3 term
    result.addScaledVector(k3, 2);

    // k4 term
    result.add(k4);

    // Scale by h/6
    result.multiplyScalar(h / 6);

    return result;
  }
}

/**
 * Create an integrator based on type
 */
export function createIntegrator(
  field: TensorField,
  params: IntegratorParams,
  type: 'euler' | 'rk4' = 'euler',
): FieldIntegrator {
  if (type === 'rk4') {
    return new RK4Integrator(field, params);
  }
  return new EulerIntegrator(field, params);
}
