/**
 * BasisField - Grid and Radial tensor field components
 *
 * Basis fields are combined to create a TensorField.
 * Each field contributes a directional preference.
 *
 * @see MapGenerator/src/ts/impl/basis_field.ts
 */

import { Vector2 } from 'three';
import { Tensor } from '../Entities/Tensor';

/**
 * Field type enumeration
 */
export const FieldType = {
  Grid: 'Grid',
  Radial: 'Radial',
} as const;

export type FieldType = (typeof FieldType)[keyof typeof FieldType];

/**
 * Abstract base class for tensor field components
 */
export abstract class BasisField {
  protected _centre: Vector2;

  /**
   * Create a basis field
   * @param centre - Center point of the field
   * @param size - Influence radius
   * @param decay - How quickly influence falls off (negative = inverse)
   */
  protected _size: number;
  protected _decay: number;
  constructor(centre: Vector2, _size: number, _decay: number) {
    this._centre = centre.clone();
    this._size = _size;
    this._decay = _decay;
  }

  /** Get center point */
  get centre(): Vector2 {
    return this._centre.clone();
  }

  /** Set center point */
  set centre(v: Vector2) {
    this._centre.copy(v);
  }

  /** Get size */
  get size(): number {
    return this._size;
  }

  /** Set size */
  set size(s: number) {
    this._size = s;
  }

  /** Get decay */
  get decay(): number {
    return this._decay;
  }

  /** Set decay */
  set decay(d: number) {
    this._decay = d;
  }

  /** Field type identifier */
  abstract readonly fieldType: FieldType;

  /** Get tensor at a point (without weight) */
  abstract getTensor(point: Vector2): Tensor;

  /**
   * Get weighted tensor at a point
   * Weight decreases with distance from center
   */
  getWeightedTensor(point: Vector2, smooth: boolean): Tensor {
    const weight = this.getTensorWeight(point, smooth);
    return this.getTensor(point).scale(weight);
  }

  /**
   * Calculate weight based on distance from center
   * Weight interpolates between 0 and 1 based on decay
   */
  protected getTensorWeight(point: Vector2, smooth: boolean): number {
    const normDistanceToCentre = point.clone().sub(this._centre).length() / this._size;

    if (smooth) {
      // Inverse distance decay
      return normDistanceToCentre ** -this._decay;
    }

    // Stop decay=0 from turning weight into 1 outside size
    if (this._decay === 0 && normDistanceToCentre >= 1) {
      return 0;
    }

    // Linear decay from 1 at center to 0 at edge
    return Math.max(0, 1 - normDistanceToCentre) ** this._decay;
  }

  /**
   * Move center by delta
   */
  moveCenter(delta: Vector2): void {
    this._centre.add(delta);
  }
}

/**
 * Grid tensor field
 * Produces parallel lines in a fixed direction
 */
export class GridBasisField extends BasisField {
  readonly fieldType = FieldType.Grid;

  /**
   * Create a grid field
   * @param centre - Center point
   * @param size - Influence radius
   * @param decay - Weight decay factor
   * @param theta - Direction angle in radians (0 = horizontal)
   */
  private _theta: number;
  constructor(centre: Vector2, size: number, decay: number, _theta: number) {
    super(centre, size, decay);
    this._theta = _theta;
  }

  /** Get direction angle */
  get theta(): number {
    return this._theta;
  }

  /** Set direction angle */
  set theta(t: number) {
    this._theta = t;
  }

  /**
   * Get tensor at point
   * Grid field produces constant direction tensor
   */
  getTensor(_point: Vector2): Tensor {
    // Tensor represented as [cos(2θ), sin(2θ)]
    const cos = Math.cos(2 * this._theta);
    const sin = Math.sin(2 * this._theta);
    return new Tensor(1, [cos, sin]);
  }
}

/**
 * Radial tensor field
 * Produces concentric circles radiating from center
 */
export class RadialBasisField extends BasisField {
  readonly fieldType = FieldType.Radial;

  /**
   * Create a radial field
   * @param centre - Center point (radiates from here)
   * @param size - Influence radius
   * @param decay - Weight decay factor
   */
  constructor(centre: Vector2, size: number, decay: number) {
    super(centre, size, decay);
  }

  /**
   * Get tensor at point
   * Radial field produces tangent to circle through point
   */
  getTensor(point: Vector2): Tensor {
    // Vector from center to point
    const t = point.clone().sub(this._centre);

    // Tangent direction (perpendicular to radial)
    // This creates the concentric circle pattern
    const t1 = t.y ** 2 - t.x ** 2;
    const t2 = -2 * t.x * t.y;

    return new Tensor(1, [t1, t2]);
  }
}

/**
 * Create a grid field from config
 */
export function createGridField(
  centre: Vector2,
  size: number,
  decay: number,
  theta: number,
): GridBasisField {
  return new GridBasisField(centre, size, decay, theta);
}

/**
 * Create a radial field from config
 */
export function createRadialField(centre: Vector2, size: number, decay: number): RadialBasisField {
  return new RadialBasisField(centre, size, decay);
}
