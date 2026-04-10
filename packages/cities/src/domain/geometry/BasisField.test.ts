/**
 * Tests for BasisField classes
 */

import { describe, it, expect } from 'bun:test';
import { Vector2 } from 'three';
import { GridBasisField, RadialBasisField, FieldType } from './BasisField';

describe('BasisField', () => {
  describe('GridBasisField', () => {
    it('creates horizontal field with theta=0', () => {
      const centre = new Vector2(50, 50);
      const grid = new GridBasisField(centre, 100, 1, 0);

      const tensor = grid.getTensor(new Vector2(0, 0));
      const major = tensor.getMajor();

      // Horizontal direction
      expect(major.x).toBeCloseTo(1, 5);
      expect(major.y).toBeCloseTo(0, 5);
    });

    it('creates field at angle theta', () => {
      // Grid's theta directly determines the major direction
      const centre = new Vector2(50, 50);
      const grid = new GridBasisField(centre, 100, 1, Math.PI / 8);

      const major = grid.getTensor(new Vector2(0, 0)).getMajor();

      // Major direction is at angle theta = π/8 (22.5°)
      expect(major.x).toBeCloseTo(Math.cos(Math.PI / 8), 3);
      expect(major.y).toBeCloseTo(Math.sin(Math.PI / 8), 3);
    });

    it('tensor is constant across field', () => {
      const centre = new Vector2(50, 50);
      const grid = new GridBasisField(centre, 100, 1, 0.5);

      const t1 = grid.getTensor(new Vector2(10, 10));
      const t2 = grid.getTensor(new Vector2(90, 90));

      // Same direction everywhere
      expect(t1.theta).toBeCloseTo(t2.theta, 5);
    });

    it('weight decreases with distance from center', () => {
      const centre = new Vector2(50, 50);
      const grid = new GridBasisField(centre, 100, 1, 0);

      // getTensor returns unweighted (always r=1)
      // Use getWeightedTensor to see distance effect
      const wCenter = grid.getWeightedTensor(new Vector2(50, 50), false).r;

      // At edge (distance = size, weight should be 0)
      const wEdge = grid.getWeightedTensor(new Vector2(150, 50), false).r;

      expect(wCenter).toBeGreaterThan(wEdge);
    });

    it('has correct field type', () => {
      const grid = new GridBasisField(new Vector2(0, 0), 100, 1, 0);
      expect(grid.fieldType).toBe(FieldType.Grid);
    });

    it('can update theta', () => {
      const grid = new GridBasisField(new Vector2(0, 0), 100, 1, 0);

      // Set theta to π/8
      grid.theta = Math.PI / 8;

      // Major direction follows theta directly
      const major = grid.getTensor(new Vector2(0, 0)).getMajor();
      expect(major.x).toBeCloseTo(Math.cos(Math.PI / 8), 3);
      expect(major.y).toBeCloseTo(Math.sin(Math.PI / 8), 3);
    });
  });

  describe('RadialBasisField', () => {
    it('creates radial pattern centered at origin', () => {
      const centre = new Vector2(50, 50);
      const radial = new RadialBasisField(centre, 100, 1);

      // Test point to the right of center
      const point = new Vector2(60, 50);
      const tensor = radial.getTensor(point);
      const major = tensor.getMajor();

      // Direction should be tangent to circle (vertical)
      expect(Math.abs(major.y)).toBeGreaterThan(0.9);
    });

    it('creates tangential directions', () => {
      const centre = new Vector2(0, 0);
      const radial = new RadialBasisField(centre, 100, 1);

      // Point to the right -> tangent is vertical
      const right = radial.getTensor(new Vector2(50, 0)).getMajor();
      expect(Math.abs(right.x)).toBeLessThan(0.1);
      expect(Math.abs(right.y)).toBeGreaterThan(0.9);

      // Point above -> tangent is horizontal
      const top = radial.getTensor(new Vector2(0, 50)).getMajor();
      expect(Math.abs(top.y)).toBeLessThan(0.1);
      expect(Math.abs(top.x)).toBeGreaterThan(0.9);
    });

    it('has correct field type', () => {
      const radial = new RadialBasisField(new Vector2(0, 0), 100, 1);
      expect(radial.fieldType).toBe(FieldType.Radial);
    });

    it('weight decreases with distance', () => {
      const centre = new Vector2(50, 50);
      const radial = new RadialBasisField(centre, 100, 1);

      // getTensor returns unweighted tensor (r=1)
      // Use getWeightedTensor to see distance effect
      const wNear = radial.getWeightedTensor(new Vector2(51, 50), false).r;
      const wFar = radial.getWeightedTensor(new Vector2(140, 50), false).r;

      expect(wNear).toBeGreaterThan(wFar);
    });
  });

  describe('common functionality', () => {
    it('center can be updated', () => {
      const field = new GridBasisField(new Vector2(0, 0), 100, 1, 0);

      field.centre = new Vector2(50, 50);
      expect(field.centre.x).toBe(50);
      expect(field.centre.y).toBe(50);
    });

    it('moveCenter shifts center by delta', () => {
      const field = new GridBasisField(new Vector2(50, 50), 100, 1, 0);

      field.moveCenter(new Vector2(10, -5));

      expect(field.centre.x).toBe(60);
      expect(field.centre.y).toBe(45);
    });

    it('size and decay can be updated', () => {
      const field = new GridBasisField(new Vector2(0, 0), 100, 1, 0);

      field.size = 200;
      field.decay = 2;

      expect(field.size).toBe(200);
      expect(field.decay).toBe(2);
    });
  });
});