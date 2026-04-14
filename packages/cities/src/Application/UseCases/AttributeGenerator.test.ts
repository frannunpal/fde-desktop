/**
 * AttributeGenerator Tests
 */

import { describe, it, expect } from 'vitest';
import { AttributeGenerator, AttributeRegistry, PREDEFINED_SCHEMAS } from './AttributeGenerator';
import { REGIONAL_PROFILES } from '../../Domain/Entities/RegionalProfile';

describe('AttributeGenerator', () => {
  const profiles = REGIONAL_PROFILES;

  describe('constructor', () => {
    it('should create generator with schemas', () => {
      const generator = new AttributeGenerator(PREDEFINED_SCHEMAS, profiles);
      expect(generator).toBeDefined();
    });
  });

  describe('generateAttributes', () => {
    it('should generate deterministic attributes', () => {
      const generator = new AttributeGenerator(PREDEFINED_SCHEMAS, profiles);
      const attrs1 = generator.generateAttributes(
        'b1',
        'TestCity',
        'residential',
        profiles['residential'],
      );
      const attrs2 = generator.generateAttributes(
        'b1',
        'TestCity',
        'residential',
        profiles['residential'],
      );

      expect(attrs1).toEqual(attrs2);
    });

    it('should include all schema attributes', () => {
      const generator = new AttributeGenerator(PREDEFINED_SCHEMAS, profiles);
      const attrs = generator.generateAttributes(
        'b1',
        'TestCity',
        'residential',
        profiles['residential'],
      );

      expect(attrs.residents).toBeDefined();
      expect(attrs.manager).toBeDefined();
      expect(attrs.ipAddress).toBeDefined();
      expect(attrs.securityLevel).toBeDefined();
      expect(attrs.buildingCode).toBeDefined();
      expect(attrs.neighborhoodId).toBeDefined();
    });

    it('should use neighborhoodId for zone generator', () => {
      const generator = new AttributeGenerator(PREDEFINED_SCHEMAS, profiles);
      const attrs = generator.generateAttributes(
        'b1',
        'TestCity',
        'industrial',
        profiles['industrial'],
      );

      expect(attrs.neighborhoodId).toBe('industrial');
    });
  });
});

describe('AttributeRegistry', () => {
  describe('constructor', () => {
    it('should create with default schemas', () => {
      const registry = new AttributeRegistry();
      expect(registry).toBeDefined();
    });

    it('should accept custom schemas', () => {
      const customSchemas = [{ id: 'custom', type: 'string', generator: 'name' }];
      const registry = new AttributeRegistry(customSchemas, REGIONAL_PROFILES);
      expect(registry).toBeDefined();
    });
  });

  describe('generate', () => {
    it('should generate attributes via registry', () => {
      const registry = new AttributeRegistry();
      const attrs = registry.generate(
        'b1',
        'TestCity',
        'residential',
        REGIONAL_PROFILES['residential'],
      );

      expect(attrs.residents).toBeDefined();
    });

    it('should be deterministic across calls', () => {
      const registry = new AttributeRegistry();
      const attrs1 = registry.generate(
        'b1',
        'TestCity',
        'residential',
        REGIONAL_PROFILES['residential'],
      );
      const attrs2 = registry.generate(
        'b1',
        'TestCity',
        'residential',
        REGIONAL_PROFILES['residential'],
      );

      expect(attrs1).toEqual(attrs2);
    });
  });
});
