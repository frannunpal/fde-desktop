/**
 * TensorField - Combines basis fields with noise for city generation
 *
 * The tensor field defines directional preferences at each point.
 * Multiple basis fields (Grid, Radial) are combined and modified
 * by noise in parks and optionally globally.
 *
 * @see MapGenerator/src/ts/impl/tensor_field.ts
 */

import { Vector2 } from 'three';
import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';
import { Tensor } from '../Entities/Tensor';
import { BasisField, GridBasisField, RadialBasisField } from './BasisField';

/**
 * Noise configuration parameters
 */
export interface NoiseParams {
  /** Enable global noise across entire field */
  globalNoise: boolean;
  /** Noise scale for parks */
  noiseSizePark: number;
  /** Max rotation angle for parks (degrees) */
  noiseAnglePark: number;
  /** Noise scale for global */
  noiseSizeGlobal: number;
  /** Max rotation angle for global (degrees) */
  noiseAngleGlobal: number;
}

/**
 * Default noise parameters
 */
export const DEFAULT_NOISE_PARAMS: NoiseParams = {
  globalNoise: false,
  noiseSizePark: 100,
  noiseAnglePark: 45,
  noiseSizeGlobal: 200,
  noiseAngleGlobal: 30,
};

/**
 * Tensor field combining multiple basis fields
 *
 * Use:
 * 1. Create TensorField with seed
 * 2. Add grid/radial fields
 * 3. Set parks, sea, river polygons
 * 4. Sample points to get directional tensors
 */
export class TensorField {
  private basisFields: BasisField[] = [];
  private noise2D: NoiseFunction2D;

  /** Park polygons (noise applied here) */
  public parks: Vector2[][] = [];

  /** Sea polygon (tensor = zero) */
  public sea: Vector2[] = [];

  /** River polygon (tensor = zero unless ignored) */
  public river: Vector2[] = [];

  /** Ignore river for onLand check */
  public ignoreRiver = false;

  /** Smooth boundary transitions */
  public smooth = false;

  /**
   * Create a tensor field
   * @param noiseParams - Noise configuration
   * @param seed - Random seed for noise (optional)
   */
  public noiseParams: NoiseParams;
  constructor(noiseParams: NoiseParams = DEFAULT_NOISE_PARAMS, seed?: () => number) {
    this.noiseParams = noiseParams;
    // Create noise with optional PRNG
    this.noise2D = createNoise2D(seed);
  }

  /**
   * Enable global noise for coastline/river generation
   */
  enableGlobalNoise(angle: number, size: number): void {
    this.noiseParams.globalNoise = true;
    this.noiseParams.noiseAngleGlobal = angle;
    this.noiseParams.noiseSizeGlobal = size;
  }

  /**
   * Disable global noise
   */
  disableGlobalNoise(): void {
    this.noiseParams.globalNoise = false;
  }

  /**
   * Add a grid field
   */
  addGrid(centre: Vector2, size: number, decay: number, theta: number): void {
    const grid = new GridBasisField(centre, size, decay, theta);
    this.addField(grid);
  }

  /**
   * Add a radial field
   */
  addRadial(centre: Vector2, size: number, decay: number): void {
    const radial = new RadialBasisField(centre, size, decay);
    this.addField(radial);
  }

  /**
   * Add a basis field
   */
  addField(field: BasisField): void {
    this.basisFields.push(field);
  }

  /**
   * Remove a basis field
   */
  removeField(field: BasisField): void {
    const index = this.basisFields.indexOf(field);
    if (index > -1) {
      this.basisFields.splice(index, 1);
    }
  }

  /**
   * Reset the field
   */
  reset(): void {
    this.basisFields = [];
    this.parks = [];
    this.sea = [];
    this.river = [];
  }

  /**
   * Get all center points of basis fields
   */
  getCentrePoints(): Vector2[] {
    return this.basisFields.map(field => field.centre);
  }

  /**
   * Get all basis fields
   */
  getBasisFields(): BasisField[] {
    return [...this.basisFields];
  }

  /**
   * Get all grid basis fields
   */
  getGridFields(): GridBasisField[] {
    return this.basisFields.filter(
      (field): field is GridBasisField => field instanceof GridBasisField,
    );
  }

  /**
   * Get all radial basis fields
   */
  getRadialFields(): RadialBasisField[] {
    return this.basisFields.filter(
      (field): field is RadialBasisField => field instanceof RadialBasisField,
    );
  }

  /**
   * Sample the tensor field at a point
   * Returns the combined tensor from all basis fields
   */
  samplePoint(point: Vector2): Tensor {
    // Return zero tensor if not on land
    if (!this.onLand(point)) {
      return Tensor.zero;
    }

    // Default field if no basis fields
    if (this.basisFields.length === 0) {
      return new Tensor(1, [1, 0]); // Horizontal default
    }

    // Combine all basis fields
    const tensorAcc = Tensor.zero;
    for (const field of this.basisFields) {
      tensorAcc.add(field.getWeightedTensor(point, this.smooth), this.smooth);
    }

    // Add noise in parks
    if (this.inParks(point)) {
      tensorAcc.rotate(
        this.getRotationalNoise(
          point,
          this.noiseParams.noiseSizePark,
          this.noiseParams.noiseAnglePark,
        ),
      );
    }

    // Add global noise if enabled
    if (this.noiseParams.globalNoise) {
      tensorAcc.rotate(
        this.getRotationalNoise(
          point,
          this.noiseParams.noiseSizeGlobal,
          this.noiseParams.noiseAngleGlobal,
        ),
      );
    }

    return tensorAcc;
  }

  /**
   * Check if a point is on land (not in sea or river)
   */
  onLand(point: Vector2): boolean {
    // Check if in sea
    const inSea = this.insidePolygon(point, this.sea);
    if (inSea) return false;

    // Check river if not ignoring
    if (!this.ignoreRiver && this.river.length > 0) {
      return !this.insidePolygon(point, this.river);
    }

    return true;
  }

  /**
   * Check if a point is inside any park
   */
  inParks(point: Vector2): boolean {
    for (const park of this.parks) {
      if (this.insidePolygon(point, park)) return true;
    }
    return false;
  }

  /**
   * Get rotational noise value at a point
   * @param point - Position to sample
   * @param noiseSize - Scale of noise features
   * @param noiseAngle - Maximum angle deviation (degrees)
   */
  private getRotationalNoise(point: Vector2, noiseSize: number, noiseAngle: number): number {
    const noiseValue = this.noise2D(point.x / noiseSize, point.y / noiseSize);
    // noise2D returns -1 to 1, scale to angle
    return (noiseValue * noiseAngle * Math.PI) / 180;
  }

  /**
   * Check if point is inside polygon (ray casting)
   * TODO: Replace with jsts when PolygonUtil is implemented
   */
  private insidePolygon(point: Vector2, polygon: Vector2[]): boolean {
    if (polygon.length < 3) return false;

    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x,
        yi = polygon[i].y;
      const xj = polygon[j].x,
        yj = polygon[j].y;

      const intersect =
        yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

      if (intersect) inside = !inside;
    }

    return inside;
  }
}
