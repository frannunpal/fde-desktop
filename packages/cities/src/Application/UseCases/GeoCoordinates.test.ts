/**
 * Tests for GeoCoordinates
 */

import { describe, it, expect } from 'vitest';
import { seedToCoordinates, formatCoordinatesDMS, formatCoordinatesDD } from './GeoCoordinates';

describe('seedToCoordinates', () => {
  it('should return coordinates within valid ranges', () => {
    const coords = seedToCoordinates('test-seed');

    expect(coords.lat).toBeGreaterThanOrEqual(-60);
    expect(coords.lat).toBeLessThanOrEqual(75);
    expect(coords.lon).toBeGreaterThanOrEqual(-180);
    expect(coords.lon).toBeLessThanOrEqual(180);
  });

  it('should produce deterministic results for same seed', () => {
    const coords1 = seedToCoordinates('my-city');
    const coords2 = seedToCoordinates('my-city');

    expect(coords1.lat).toBe(coords2.lat);
    expect(coords1.lon).toBe(coords2.lon);
  });

  it('should produce different results for different seeds', () => {
    const coords1 = seedToCoordinates('city-a');
    const coords2 = seedToCoordinates('city-b');

    // Statistical assertion: different seeds almost always give different coords
    expect(coords1.lat !== coords2.lat || coords1.lon !== coords2.lon).toBe(true);
  });

  it('should produce coordinates with 6 decimal precision', () => {
    const coords = seedToCoordinates('precision-test');

    // Check that coordinates have at most 6 decimal places
    const latDecimals = (coords.lat.toString().split('.')[1] || '').length;
    const lonDecimals = (coords.lon.toString().split('.')[1] || '').length;

    expect(latDecimals).toBeLessThanOrEqual(6);
    expect(lonDecimals).toBeLessThanOrEqual(6);
  });

  it('should handle empty seed', () => {
    const coords = seedToCoordinates('');

    expect(coords.lat).toBeGreaterThanOrEqual(-60);
    expect(coords.lat).toBeLessThanOrEqual(75);
  });

  it('should handle special characters in seed', () => {
    const coords = seedToCoordinates('test-city-123!@#$%');

    expect(coords.lat).toBeGreaterThanOrEqual(-60);
    expect(coords.lat).toBeLessThanOrEqual(75);
  });
});

describe('formatCoordinatesDMS', () => {
  it('should format positive coordinates correctly', () => {
    const formatted = formatCoordinatesDMS(40.125, -3.708);

    expect(formatted).toContain('N');
    expect(formatted).toContain('W');
    expect(formatted).toContain('40');
  });

  it('should format negative latitude as South', () => {
    const formatted = formatCoordinatesDMS(-33.856, 151.215);

    expect(formatted).toContain('S');
    expect(formatted).toContain('E');
  });

  it('should format zero coordinates', () => {
    const formatted = formatCoordinatesDMS(0, 0);

    expect(formatted).toContain('N');
    expect(formatted).toContain('E');
  });
});

describe('formatCoordinatesDD', () => {
  it('should format with 6 decimal places', () => {
    const formatted = formatCoordinatesDD(40.123456789, -3.654321);

    expect(formatted).toContain('40.123457');
    expect(formatted).toContain('3.654321');
  });

  it('should show correct hemisphere', () => {
    const formatted = formatCoordinatesDD(-33.856, 151.215);

    expect(formatted).toContain('S');
    expect(formatted).toContain('E');
  });
});
