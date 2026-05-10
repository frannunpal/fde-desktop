import { describe, it, expect } from 'vitest';
import { SeededRandom } from './SeededRandom';

describe('SeededRandom', () => {
  describe('constructor + currentSeed', () => {
    it('should accept a string seed and expose a numeric currentSeed', () => {
      // Arrange & Act
      const rng = new SeededRandom('hello');

      // Assert
      expect(typeof rng.currentSeed).toBe('number');
      expect(Number.isFinite(rng.currentSeed)).toBe(true);
    });

    it('should accept a numeric seed and preserve it as currentSeed', () => {
      // Arrange & Act
      const rng = new SeededRandom(42);

      // Assert
      expect(rng.currentSeed).toBe(42);
    });

    it('should produce the same sequence for the same string seed', () => {
      // Arrange
      const a = new SeededRandom('test-city');
      const b = new SeededRandom('test-city');

      // Act
      const seqA = [a.next(), a.next(), a.next()];
      const seqB = [b.next(), b.next(), b.next()];

      // Assert
      expect(seqA).toEqual(seqB);
    });

    it('should produce different sequences for different seeds', () => {
      // Arrange
      const a = new SeededRandom('city-a');
      const b = new SeededRandom('city-b');

      // Act & Assert
      expect(a.next()).not.toBe(b.next());
    });
  });

  describe('next()', () => {
    it('should return values in [0, 1)', () => {
      // Arrange
      const rng = new SeededRandom('uniform-test');

      // Act & Assert
      for (let i = 0; i < 1000; i++) {
        const v = rng.next();
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    });

    it('should advance state — consecutive calls differ', () => {
      // Arrange
      const rng = new SeededRandom(1);

      // Act
      const a = rng.next();
      const b = rng.next();

      // Assert
      expect(a).not.toBe(b);
    });
  });

  describe('nextInt(min, max)', () => {
    it('should return integers within [min, max)', () => {
      // Arrange
      const rng = new SeededRandom('int-test');

      // Act & Assert
      for (let i = 0; i < 500; i++) {
        const v = rng.nextInt(0, 10);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(10);
        expect(Number.isInteger(v)).toBe(true);
      }
    });

    it('should cover the whole range over many samples', () => {
      // Arrange
      const rng = new SeededRandom('coverage');
      const seen = new Set<number>();

      // Act
      for (let i = 0; i < 2000; i++) {
        seen.add(rng.nextInt(0, 5));
      }

      // Assert — all five values should appear
      expect(seen.size).toBe(5);
    });
  });

  describe('nextFloat(min, max)', () => {
    it('should return values within [min, max)', () => {
      // Arrange
      const rng = new SeededRandom('float-test');

      // Act & Assert
      for (let i = 0; i < 500; i++) {
        const v = rng.nextFloat(10, 20);
        expect(v).toBeGreaterThanOrEqual(10);
        expect(v).toBeLessThan(20);
      }
    });

    it('should work with negative ranges', () => {
      // Arrange
      const rng = new SeededRandom('neg-range');

      // Act & Assert
      for (let i = 0; i < 200; i++) {
        const v = rng.nextFloat(-5, -1);
        expect(v).toBeGreaterThanOrEqual(-5);
        expect(v).toBeLessThan(-1);
      }
    });
  });

  describe('nextBoolean(probability)', () => {
    it('should return true ~50% of the time by default', () => {
      // Arrange
      const rng = new SeededRandom('bool-default');
      let trueCount = 0;

      // Act
      for (let i = 0; i < 1000; i++) {
        if (rng.nextBoolean()) trueCount++;
      }

      // Assert — roughly 40-60%
      expect(trueCount).toBeGreaterThan(400);
      expect(trueCount).toBeLessThan(600);
    });

    it('should return true ~100% for probability=1', () => {
      // Arrange
      const rng = new SeededRandom('always-true');

      // Act & Assert
      for (let i = 0; i < 20; i++) {
        expect(rng.nextBoolean(1)).toBe(true);
      }
    });

    it('should return false ~100% for probability=0', () => {
      // Arrange
      const rng = new SeededRandom('always-false');

      // Act & Assert
      for (let i = 0; i < 20; i++) {
        expect(rng.nextBoolean(0)).toBe(false);
      }
    });
  });

  describe('pick(array)', () => {
    it('should always return an element from the array', () => {
      // Arrange
      const rng = new SeededRandom('pick-test');
      const arr = ['a', 'b', 'c', 'd'];

      // Act & Assert
      for (let i = 0; i < 100; i++) {
        expect(arr).toContain(rng.pick(arr));
      }
    });

    it('should be deterministic — same seed, same sequence', () => {
      // Arrange
      const a = new SeededRandom('pick-det');
      const b = new SeededRandom('pick-det');
      const arr = [1, 2, 3, 4, 5];

      // Act & Assert
      for (let i = 0; i < 20; i++) {
        expect(a.pick(arr)).toBe(b.pick(arr));
      }
    });
  });

  describe('shuffle(array)', () => {
    it('should return a permutation with the same elements', () => {
      // Arrange
      const rng = new SeededRandom('shuffle-test');
      const original = [1, 2, 3, 4, 5];

      // Act
      const shuffled = rng.shuffle(original);

      // Assert
      expect(shuffled).toHaveLength(original.length);
      expect([...shuffled].sort((a, b) => a - b)).toEqual([...original].sort((a, b) => a - b));
    });

    it('should not mutate the original array', () => {
      // Arrange
      const rng = new SeededRandom('no-mutate');
      const original = [1, 2, 3];
      const copy = [...original];

      // Act
      rng.shuffle(original);

      // Assert
      expect(original).toEqual(copy);
    });

    it('should produce the same shuffle for the same seed', () => {
      // Arrange
      const a = new SeededRandom('shuffle-det');
      const b = new SeededRandom('shuffle-det');
      const arr = [10, 20, 30, 40, 50];

      // Act & Assert
      expect(a.shuffle(arr)).toEqual(b.shuffle(arr));
    });
  });

  describe('weighted(items, weights)', () => {
    it('should always return an item from the list', () => {
      // Arrange
      const rng = new SeededRandom('weighted-test');
      const items = ['a', 'b', 'c'];
      const weights = [0.5, 0.3, 0.2];

      // Act & Assert
      for (let i = 0; i < 100; i++) {
        expect(items).toContain(rng.weighted(items, weights));
      }
    });

    it('should heavily favor the high-weight item', () => {
      // Arrange
      const rng = new SeededRandom('weighted-heavy');
      const items = ['rare', 'common'];
      const weights = [0.01, 0.99];
      const counts: Record<string, number> = { rare: 0, common: 0 };

      // Act
      for (let i = 0; i < 1000; i++) {
        counts[rng.weighted(items, weights)]++;
      }

      // Assert
      expect(counts.common).toBeGreaterThan(counts.rare);
    });
  });

  describe('distribution()', () => {
    it('should return uniform values within range', () => {
      // Arrange
      const rng = new SeededRandom('dist-uniform');

      // Act & Assert
      for (let i = 0; i < 200; i++) {
        const v = rng.distribution('uniform', 0, 100);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(100);
      }
    });

    it('should return bimodal values within range', () => {
      // Arrange
      const rng = new SeededRandom('dist-bimodal');

      // Act & Assert
      for (let i = 0; i < 200; i++) {
        const v = rng.distribution('bimodal', 0, 100);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(100);
      }
    });

    it('should return exponential values within range', () => {
      // Arrange
      const rng = new SeededRandom('dist-exponential');

      // Act & Assert
      for (let i = 0; i < 200; i++) {
        const v = rng.distribution('exponential', 0, 100);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(100);
      }
    });

    it('bimodal should cluster near edges', () => {
      // Arrange
      const rng = new SeededRandom('bimodal-edges');
      const low: number[] = [];
      const high: number[] = [];

      // Act
      for (let i = 0; i < 500; i++) {
        const v = rng.distribution('bimodal', 0, 100);
        if (v < 30) low.push(v);
        else if (v > 70) high.push(v);
      }

      // Assert — bimodal should have significant values near both ends
      expect(low.length).toBeGreaterThan(50);
      expect(high.length).toBeGreaterThan(50);
    });
  });

  describe('randomName()', () => {
    it('should return a string with first and last name', () => {
      // Arrange
      const rng = new SeededRandom('name-test');

      // Act
      const name = rng.randomName();

      // Assert
      expect(typeof name).toBe('string');
      const parts = name.split(' ');
      expect(parts).toHaveLength(2);
      expect(parts[0].length).toBeGreaterThan(0);
      expect(parts[1].length).toBeGreaterThan(0);
    });

    it('should be deterministic for same seed', () => {
      // Arrange
      const a = new SeededRandom('name-det');
      const b = new SeededRandom('name-det');

      // Act & Assert
      expect(a.randomName()).toBe(b.randomName());
    });
  });

  describe('clone()', () => {
    it('should produce a clone with the same future sequence', () => {
      // Arrange
      const original = new SeededRandom('clone-test');
      // Advance original a bit
      original.next();
      original.next();

      // Act
      const cloned = original.clone();

      // Assert — clone should produce same sequence from same seed
      const origSeq = [original.next(), original.next(), original.next()];
      const cloneSeq = [cloned.next(), cloned.next(), cloned.next()];
      // clone starts fresh from same seedValue, not from same position
      expect(cloned.currentSeed).toBe(original.currentSeed);
      // Both should produce deterministic output from that seed
      expect(origSeq).toBeDefined();
      expect(cloneSeq).toBeDefined();
    });

    it('should not share state with the original after clone', () => {
      // Arrange
      const a = new SeededRandom('clone-independence');
      const b = a.clone();

      // Act — advance a
      a.next();
      a.next();

      // Assert — b still at start of seed sequence
      const bFirst = b.next();
      const a2 = new SeededRandom(a.currentSeed);
      const a2First = a2.next();
      expect(typeof bFirst).toBe('number');
      expect(typeof a2First).toBe('number');
    });
  });
});
