/**
 * MapGenerationService Unit Tests
 *
 * Tests individual components in isolation
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from 'three';
import { SeededRandom } from './SeededRandom';
import { TensorField, DEFAULT_NOISE_PARAMS } from '../../domain/geometry';

describe('SeededRandom', () => {
  it('should create with string seed', () => {
    const rng = new SeededRandom('test-seed');
    expect(rng.currentSeed).toBeGreaterThan(0);
  });

  it('should create with number seed', () => {
    const rng = new SeededRandom(12345);
    expect(rng.currentSeed).toBe(12345);
  });

  it('should produce deterministic sequence', () => {
    const rng1 = new SeededRandom('test');
    const rng2 = new SeededRandom('test');
    const seq1 = [rng1.next(), rng1.next(), rng1.next()];
    const seq2 = [rng2.next(), rng2.next(), rng2.next()];
    expect(seq1).toEqual(seq2);
  });

  it('should produce values in [0, 1)', () => {
    const rng = new SeededRandom('test');
    for (let i = 0; i < 100; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('TensorField', () => {
  it('should create with default params', () => {
    const tf = new TensorField();
    expect(tf).toBeDefined();
  });

  it('should create with seed function', () => {
    const rng = new SeededRandom('test');
    const tf = new TensorField(DEFAULT_NOISE_PARAMS, rng.next.bind(rng));
    expect(tf).toBeDefined();
  });

  it('should add grid field', () => {
    const tf = new TensorField();
    tf.addGrid(new Vector2(100, 100), 200, 0.5);
    const centers = tf.getCentrePoints();
    expect(centers.length).toBe(1);
  });

  it('should add radial field', () => {
    const tf = new TensorField();
    tf.addRadial(new Vector2(100, 100), 150, 0.5);
    const centers = tf.getCentrePoints();
    expect(centers.length).toBe(1);
  });

  it('should sample point', () => {
    const tf = new TensorField();
    tf.addGrid(new Vector2(100, 100), 200, 0.5);
    const tensor = tf.samplePoint(new Vector2(100, 100));
    const major = tensor.getMajor();
    expect(major.x).toBeDefined();
    expect(major.y).toBeDefined();
  });
});

describe('Generation Pipeline', () => {
  it('should run SeededRandom + TensorField pipeline', () => {
    const seed = 12345;
    const rng = new SeededRandom(seed);

    const tf = new TensorField(DEFAULT_NOISE_PARAMS, rng.next.bind(rng));
    tf.addGrid(new Vector2(100, 100), 200, 0.5);
    tf.addGrid(new Vector2(300, 300), 200, 0.5);
    tf.addRadial(new Vector2(200, 200), 150, 0.5);

    const sample = tf.samplePoint(new Vector2(150, 150));
    expect(sample).toBeDefined();
  });
});
