/**
 * SeededRandom - Deterministic PRNG
 *
 * Uses MurmurHash3 for string seeds and Mulberry32 for number seeds.
 * Same seed always produces the same sequence.
 *
 * @see ACTION_PLAN.md - Fase 6
 */

/**
 * MurmurHash3 (32-bit) for string seeds
 * Returns a 32-bit integer hash
 */
function murmurHash3(str: string): number {
  let h = 0xdeadbeef; // Initial seed
  let i = 0;
  const len = str.length;

  while (i < len) {
    let k = str.charCodeAt(i++);

    // Mix
    k = (k * 0xcc9e2d51) >>> 0;
    k = (k << 15) | (k >>> 17);
    k = (k * 0x1b873593) >>> 0;

    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = ((h * 5 + 0xe6546b64) >>> 0);
  }

  // Final mix
  h ^= len;
  h ^= h >>> 16;
  h = (h * 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = (h * 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;

  return h >>> 0;
}

/**
 * Mulberry32 PRNG
 * Fast, 32-bit PRNG with good statistical properties
 */
function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic seeded random number generator
 */
export class SeededRandom {
  private rng: () => number;
  private seedValue: number;

  constructor(seed: string | number) {
    // Convert string to number using MurmurHash3
    this.seedValue = typeof seed === 'string' ? murmurHash3(seed) : seed;
    this.rng = mulberry32(this.seedValue);
  }

  /**
   * Get the current seed value
   */
  get currentSeed(): number {
    return this.seedValue;
  }

  /**
   * Get next random number in [0, 1)
   */
  next(): number {
    return this.rng();
  }

  /**
   * Get random integer in [min, max)
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min) + min);
  }

  /**
   * Get random float in [min, max)
   */
  nextFloat(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  /**
   * Get random boolean with probability
   */
  nextBoolean(probability = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Pick random element from array
   */
  pick<T>(array: T[]): T {
    return array[this.nextInt(0, array.length)];
  }

  /**
   * Shuffle array in place (Fisher-Yates)
   */
  shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * Get random element by weight
   * Weights should sum to 1
   */
  weighted<T>(items: T[], weights: number[]): T {
    const r = this.next();
    let sum = 0;
    for (let i = 0; i < items.length; i++) {
      sum += weights[i];
      if (r < sum) {
        return items[i];
      }
    }
    return items[items.length - 1];
  }

  /**
   * Generate random number in range with distribution
   */
  distribution(type: 'uniform' | 'bimodal' | 'exponential', min: number, max: number): number {
    switch (type) {
      case 'uniform':
        return this.nextFloat(min, max);

      case 'bimodal': {
        // 50% chance of being in each mode
        if (this.nextBoolean()) {
          return this.nextFloat(min, min + (max - min) * 0.3);
        } else {
          return this.nextFloat(max - (max - min) * 0.3, max);
        }
      }

      case 'exponential': {
        // Exponential decay favoring lower values
        const r = this.next();
        return min + (max - min) * (1 - Math.pow(1 - r, 2));
      }

      default:
        return this.nextFloat(min, max);
    }
  }

  /**
   * Generate random name
   */
  randomName(): string {
    const firstNames = [
      'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
      'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
      'Thomas', 'Sarah', 'Charles', 'Karen', 'Emma', 'Oliver', 'Ava', 'Noah', 'Sophia',
      'Liam', 'Isabella', 'Mason', 'Mia', 'Ethan', 'Charlotte', 'Lucas', 'Amelia',
    ];

    const lastNames = [
      'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
      'Rodriguez', 'Martinez', 'Wilson', 'Anderson', 'Taylor', 'Thomas', 'Moore', 'Jackson',
      'Martin', 'Lee', 'Thompson', 'White', 'Harris', 'Clark', 'Lewis', 'Robinson',
      'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker',
    ];

    return `${this.pick(firstNames)} ${this.pick(lastNames)}`;
  }

  /**
   * Clone with same seed
   */
  clone(): SeededRandom {
    return new SeededRandom(this.seedValue);
  }
}