/**
 * Tests for Building entity
 */

import { describe, it, expect } from 'bun:test';
import { Vector2 } from 'three';
import {
  createBuilding,
  serializeBuilding,
  deserializeBuilding,
  type RoofType,
  type SecurityLevel,
} from './Building';

describe('Building', () => {
  describe('createBuilding', () => {
    it('creates building with all required fields', () => {
      const footprint = [
        new Vector2(0, 0),
        new Vector2(10, 0),
        new Vector2(10, 10),
        new Vector2(0, 10),
      ];

      const building = createBuilding('test-1', footprint, 25, 'flat');

      expect(building.id).toBe('test-1');
      expect(building.footprint).toHaveLength(4);
      expect(building.height).toBe(25);
      expect(building.roofType).toBe('flat');
    });

    it('applies default attributes when not provided', () => {
      const building = createBuilding('test-2', [], 15);

      expect(building.attributes.residents).toBe(0);
      expect(building.attributes.manager).toBe('Unknown');
      expect(building.attributes.ipAddress).toBe('0.0.0.0');
      expect(building.attributes.securityLevel).toBe('medium');
    });

    it('applies custom attributes', () => {
      const building = createBuilding('test-3', [], 20, 'gabled', {
        residents: 50,
        manager: 'John Doe',
        ipAddress: '10.0.1.5',
      });

      expect(building.attributes.residents).toBe(50);
      expect(building.attributes.manager).toBe('John Doe');
      expect(building.attributes.ipAddress).toBe('10.0.1.5');
    });

    it('supports all roof types', () => {
      const roofTypes: RoofType[] = ['flat', 'gabled', 'hipped', 'mansard'];

      roofTypes.forEach(roofType => {
        const building = createBuilding('test', [], 10, roofType);
        expect(building.roofType).toBe(roofType);
      });
    });

    it('supports all security levels', () => {
      const levels: SecurityLevel[] = ['low', 'medium', 'high', 'critical'];

      levels.forEach(level => {
        const building = createBuilding('test', [], 10, 'flat', {
          securityLevel: level,
        });
        expect(building.attributes.securityLevel).toBe(level);
      });
    });
  });

  describe('serialization', () => {
    it('serializeBuilding converts Vector2 arrays to plain objects', () => {
      const building = createBuilding(
        'test-4',
        [
          new Vector2(0, 0),
          new Vector2(10, 5),
        ],
        30,
        'flat',
      );

      const serialized = serializeBuilding(building);

      expect(serialized.footprint[0]).toEqual({ x: 0, y: 0 });
      expect(serialized.footprint[1]).toEqual({ x: 10, y: 5 });
    });

    it('deserializeBuilding reconstructs Vector2 arrays', () => {
      const serialized = {
        id: 'test-5',
        footprint: [{ x: 0, y: 0 }, { x: 10, y: 10 }],
        height: 40,
        roofType: 'hipped' as RoofType,
        attributes: {
          residents: 100,
          manager: 'Jane Smith',
          ipAddress: '192.168.1.1',
          securityLevel: 'high' as SecurityLevel,
          buildingCode: 'COMM-001',
          neighborhoodId: 'downtown',
        },
      };

      const building = deserializeBuilding(serialized);

      expect(building.footprint[0]).toBeInstanceOf(Vector2);
      expect(building.footprint[0].x).toBe(0);
      expect(building.footprint[1].y).toBe(10);
    });

    it('round-trip serialization preserves data', () => {
      const original = createBuilding(
        'test-6',
        [new Vector2(5, 10), new Vector2(15, 20)],
        50,
        'mansard',
        {
          residents: 200,
          manager: 'Bob Wilson',
          ipAddress: '172.16.5.10',
          securityLevel: 'critical',
          buildingCode: 'GOV-A1',
          neighborhoodId: 'downtown',
        },
      );

      const serialized = serializeBuilding(original);
      const restored = deserializeBuilding(serialized);

      expect(restored.id).toBe(original.id);
      expect(restored.height).toBe(original.height);
      expect(restored.roofType).toBe(original.roofType);
      expect(restored.attributes.residents).toBe(original.attributes.residents);
      expect(restored.footprint[0].x).toBe(original.footprint[0].x);
    });
  });
});