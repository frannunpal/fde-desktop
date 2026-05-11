/**
 * Tensor - 2x2 symmetric tensor for directional fields
 *
 * Used in tensor fields to define preferred directions at each point.
 * Represented as [cos(2θ), sin(2θ)] with magnitude r.
 *
 * @see MapGenerator/src/ts/impl/tensor.ts
 */

import { Vector2 } from 'three';

/**
 * 2x2 symmetric tensor for tensor field calculations
 *
 * The tensor is represented by a 2-element matrix:
 * ```
 * [ matrix[0],  matrix[1] ]
 * [ matrix[1], -matrix[0] ]  (symmetric)
 * ```
 *
 * This represents a tensor with:
 * - r: magnitude (strength of directional preference)
 * - theta: principal direction angle (in radians)
 */
export class Tensor {
  private _theta: number;
  private thetaNeedsRecalc: boolean;

  /**
   * Create a new Tensor
   * @param r - Magnitude (0 = no direction, 1 = unit tensor)
   * @param matrix - [cos(2θ), sin(2θ)] representation
   */
  public r: number;
  private matrix: [number, number];
  constructor(r: number, matrix: [number, number]) {
    this.r = r;
    this.matrix = matrix;
    this._theta = this.calculateTheta();
    this.thetaNeedsRecalc = false;
  }

  /**
   * Create a tensor from an angle (in radians)
   * The tensor will have r=1 (unit magnitude)
   */
  static fromAngle(angle: number): Tensor {
    return new Tensor(1, [Math.cos(angle * 4), Math.sin(angle * 4)]);
  }

  /**
   * Create a tensor from a direction vector
   * Uses the outer product of the vector with itself
   */
  static fromVector(vector: Vector2): Tensor {
    const t1 = vector.x ** 2 - vector.y ** 2;
    const t2 = 2 * vector.x * vector.y;
    const t3 = t1 ** 2 - t2 ** 2;
    const t4 = 2 * t1 * t2;
    return new Tensor(1, [t3, t4]);
  }

  /**
   * Zero tensor (no directional preference)
   */
  static get zero(): Tensor {
    return new Tensor(0, [0, 0]);
  }

  /**
   * Principal direction angle (in radians)
   */
  get theta(): number {
    if (this.thetaNeedsRecalc) {
      this._theta = this.calculateTheta();
      this.thetaNeedsRecalc = false;
    }
    return this._theta;
  }

  /**
   * Add another tensor to this one
   * @param tensor - Tensor to add
   * @param smooth - If true, normalize the result; if false, just sum
   */
  add(tensor: Tensor, smooth: boolean): Tensor {
    this.matrix[0] = this.matrix[0] * this.r + tensor.matrix[0] * tensor.r;
    this.matrix[1] = this.matrix[1] * this.r + tensor.matrix[1] * tensor.r;

    if (smooth) {
      this.r = Math.hypot(this.matrix[0], this.matrix[1]);
      this.matrix[0] /= this.r;
      this.matrix[1] /= this.r;
    } else {
      this.r = 2;
    }

    this.thetaNeedsRecalc = true;
    return this;
  }

  /**
   * Scale this tensor by a factor
   */
  scale(s: number): Tensor {
    this.r *= s;
    this.thetaNeedsRecalc = true;
    return this;
  }

  /**
   * Rotate this tensor by an angle (in radians)
   */
  rotate(angle: number): Tensor {
    if (angle === 0) return this;

    let newTheta = this.theta + angle;
    if (newTheta < Math.PI) {
      newTheta += Math.PI;
    }
    if (newTheta >= Math.PI) {
      newTheta -= Math.PI;
    }

    this.matrix[0] = Math.cos(2 * newTheta) * this.r;
    this.matrix[1] = Math.sin(2 * newTheta) * this.r;
    this._theta = newTheta;

    return this;
  }

  /**
   * Get the major eigenvector direction
   * Returns a unit vector in the principal direction
   */
  getMajor(): Vector2 {
    if (this.r === 0) {
      return new Vector2(0, 0);
    }
    return new Vector2(Math.cos(this.theta), Math.sin(this.theta));
  }

  /**
   * Get the minor eigenvector direction
   * Returns a unit vector perpendicular to the major direction
   */
  getMinor(): Vector2 {
    if (this.r === 0) {
      return new Vector2(0, 0);
    }
    const angle = this.theta + Math.PI / 2;
    return new Vector2(Math.cos(angle), Math.sin(angle));
  }

  /**
   * Calculate theta from the matrix representation
   */
  private calculateTheta(): number {
    if (this.r === 0) return 0;
    return Math.atan2(this.matrix[1] / this.r, this.matrix[0] / this.r) / 2;
  }

  /**
   * Clone this tensor
   */
  clone(): Tensor {
    return new Tensor(this.r, [this.matrix[0], this.matrix[1]]);
  }

  /**
   * Copy values from another tensor
   */
  copy(tensor: Tensor): Tensor {
    this.r = tensor.r;
    this.matrix[0] = tensor.matrix[0];
    this.matrix[1] = tensor.matrix[1];
    this._theta = tensor.theta;
    this.thetaNeedsRecalc = false;
    return this;
  }

  /**
   * Check if this tensor equals another
   */
  equals(tensor: Tensor): boolean {
    return (
      this.r === tensor.r &&
      this.matrix[0] === tensor.matrix[0] &&
      this.matrix[1] === tensor.matrix[1]
    );
  }
}
