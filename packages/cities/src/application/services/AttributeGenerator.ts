/**
 * AttributeGenerator - Deterministic attribute generation
 *
 * All attributes are generated deterministically from seeds.
 * Same seed always produces same attributes.
 *
 * @see ACTION_PLAN.md - Fase 6
 */

import type { SecurityLevel, NeighborhoodStyle } from '../../domain/entities/Building';
import type { RegionalProfile, REGIONAL_PROFILES } from '../../domain/entities/RegionalProfile';
import { SeededRandom } from './SeededRandom';

/**
 * Attribute schema definition
 */
export interface AttributeSchema {
  id: string;
  type: 'number' | 'string' | 'enum' | 'boolean';
  generator: string;
  params?: Record<string, unknown>;
}

/**
 * Predefined attribute schemas
 */
export const PREDEFINED_SCHEMAS: AttributeSchema[] = [
  { id: 'residents', type: 'number', generator: 'range', params: { min: 1, max: 500 } },
  { id: 'manager', type: 'string', generator: 'name' },
  { id: 'ipAddress', type: 'string', generator: 'coherentIp' },
  { id: 'securityLevel', type: 'enum', generator: 'weighted', params: { values: ['low', 'medium', 'high', 'critical'], weights: [0.2, 0.5, 0.25, 0.05] } },
  { id: 'buildingCode', type: 'string', generator: 'code' },
  { id: 'neighborhoodId', type: 'string', generator: 'zone' },
];

/**
 * Generates deterministic attributes for buildings
 */
export class AttributeGenerator {
  constructor(
    private schemas: AttributeSchema[],
    private profiles: Record<NeighborhoodStyle, RegionalProfile>,
  ) {}

  /**
   * Generate all attributes for a building
   */
  generateAttributes(
    buildingId: string,
    cityName: string,
    neighborhoodId: NeighborhoodStyle,
    profile: RegionalProfile,
  ): Record<string, number | string | boolean> {
    const attributes: Record<string, number | string | boolean> = {};

    for (const schema of this.schemas) {
      const seed = `${cityName}-${buildingId}-${schema.id}`;
      const rng = new SeededRandom(seed);

      attributes[schema.id] = this.generateAttribute(schema, rng, neighborhoodId, profile);
    }

    return attributes;
  }

  /**
   * Generate single attribute value
   */
  private generateAttribute(
    schema: AttributeSchema,
    rng: SeededRandom,
    neighborhoodId: NeighborhoodStyle,
    profile: RegionalProfile,
  ): number | string | boolean {
    switch (schema.generator) {
      case 'range':
        return this.generateRange(rng, schema.params);

      case 'name':
        return rng.randomName();

      case 'coherentIp':
        return this.generateCoherentIp(rng, profile);

      case 'weighted':
        return this.generateWeighted(rng, schema.params);

      case 'code':
        return this.generateCode(rng);

      case 'zone':
        return neighborhoodId;

      case 'boolean':
        return rng.nextBoolean(schema.params?.probability as number);

      default:
        throw new Error(`Unknown generator: ${schema.generator}`);
    }
  }

  private generateRange(rng: SeededRandom, params?: Record<string, unknown>): number {
    const min = (params?.min as number) ?? 0;
    const max = (params?.max as number) ?? 100;
    return rng.nextInt(min, max);
  }

  private generateCoherentIp(rng: SeededRandom, profile: RegionalProfile): string {
    const prefix = profile.network.subnetPrefix;
    const [minSubnet, maxSubnet] = profile.network.subnetRange;
    const subnet = rng.nextInt(minSubnet, maxSubnet + 1);
    const host = rng.nextInt(1, 255);

    return `${prefix}.${subnet}.${host}`;
  }

  private generateWeighted(rng: SeededRandom, params?: Record<string, unknown>): string {
    const values = params?.values as string[];
    const weights = params?.weights as number[];
    return rng.weighted(values, weights);
  }

  private generateCode(rng: SeededRandom): string {
    const types = ['RES', 'COM', 'IND', 'MIX', 'GOV', 'EDU', 'MED'];
    const type = rng.pick(types);
    const num = rng.nextInt(1, 1000);
    return `${type}-${num.toString().padStart(4, '0')}`;
  }
}

/**
 * Registry for attribute generation
 */
export class AttributeRegistry {
  private generator: AttributeGenerator;

  constructor(schemas: AttributeSchema[] = PREDEFINED_SCHEMES, profiles = REGIONAL_PROFILES) {
    this.generator = new AttributeGenerator(schemas, profiles);
  }

  /**
   * Generate attributes for a building
   */
  generate(
    buildingId: string,
    cityName: string,
    neighborhoodId: NeighborhoodStyle,
    profile: RegionalProfile,
  ): Record<string, number | string | boolean> {
    return this.generator.generateAttributes(buildingId, cityName, neighborhoodId, profile);
  }
}

// Import REGIONAL_PROFILES for default
import { REGIONAL_PROFILES } from '../../domain/entities/RegionalProfile';
import type { RegionalProfile as RegionalProfileType } from '../../domain/entities/RegionalProfile';