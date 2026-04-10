/**
 * Tests for Tensor class
 */

import { describe, it, expect } from 'bun:test';
import { Tensor } from './Tensor';
import { Vector2 } from 'three';

describe('Tensor', () => {
  describe('static methods', () => {
    it('fromAngle creates tensor with correct direction', () => {
      const t = Tensor.fromAngle(0);
      const major = t.getMajor();
      expect(major.x).toBeCloseTo(1, 5);
      expect(major.y).toBeCloseTo(0, 5);
    });

    it('fromAngle with PI/4 creates vertical tensor (theta = 2*angle)', () => {
      // The tensor representation uses 2θ, so fromAngle(π/4) gives θ=π/2
      const t = Tensor.fromAngle(Math.PI / 4);
      const major = t.getMajor();
      // Major direction is (cos(theta), sin(theta)) = (0, 1) for theta=π/2
      expect(major.x).toBeCloseTo(0, 5);
      expect(major.y).toBeCloseTo(1, 5);
    });

    it('fromVector creates tensor from direction', () => {
      const v = new Vector2(1, 0);
      const t = Tensor.fromVector(v);
      expect(t.r).toBe(1);
    });

    it('zero returns null tensor', () => {
      const t = Tensor.zero;
      expect(t.r).toBe(0);
      expect(t.getMajor()).toEqual(new Vector2(0, 0));
      expect(t.getMinor()).toEqual(new Vector2(0, 0));
    });
  });

  describe('getMajor and getMinor', () => {
    it('major and minor are perpendicular', () => {
      const t = Tensor.fromAngle(0.5);
      const major = t.getMajor();
      const minor = t.getMinor();

      // Perpendicular vectors have dot product of 0
      const dot = major.x * minor.x + major.y * minor.y;
      expect(dot).toBeCloseTo(0, 5);
    });

    it('major and minor have unit length', () => {
      const t = Tensor.fromAngle(1.2);
      const major = t.getMajor();
      const minor = t.getMinor();

      expect(major.length()).toBeCloseTo(1, 5);
      expect(minor.length()).toBeCloseTo(1, 5);
    });
  });

  describe('operations', () => {
    it('add combines two tensors', () => {
      const t1 = Tensor.fromAngle(0);
      const t2 = Tensor.fromAngle(Math.PI / 4);
      t1.add(t2, true);

      expect(t1.r).toBeGreaterThan(0);
    });

    it('scale multiplies magnitude', () => {
      const t = Tensor.fromAngle(0);
      t.scale(2);
      expect(t.r).toBe(2);
    });

    it('rotate changes direction', () => {
      const t = Tensor.fromAngle(0);
      const thetaBefore = t.theta;

      t.rotate(Math.PI / 4);
      expect(t.theta).not.toBe(thetaBefore);
    });

    it('rotate by 0 does nothing', () => {
      const t = Tensor.fromAngle(0.5);
      const thetaBefore = t.theta;

      t.rotate(0);
      expect(t.theta).toBe(thetaBefore);
    });
  });

  describe('clone and copy', () => {
    it('clone creates independent copy', () => {
      const t1 = Tensor.fromAngle(0.5);
      const t2 = t1.clone();

      expect(t1.equals(t2)).toBe(true);

      t1.scale(2);
      expect(t2.r).not.toBe(t1.r);
    });

    it('copy transfers values', () => {
      const t1 = Tensor.fromAngle(0);
      const t2 = Tensor.fromAngle(Math.PI / 4);

      t1.copy(t2);
      expect(t1.equals(t2)).toBe(true);
    });
  });

  describe('theta property', () => {
    it('theta returns principal direction (2x the input angle)', () => {
      // Tensor uses 2θ in representation, so fromAngle(θ) gives theta = 2θ
      const t = Tensor.fromAngle(0.3);
      expect(t.theta).toBeCloseTo(0.6, 5);
    });

    it('theta updates after operations', () => {
      const t = Tensor.fromAngle(0);
      t.rotate(0.5);
      expect(t.theta).not.toBe(0);
    });
  });
});