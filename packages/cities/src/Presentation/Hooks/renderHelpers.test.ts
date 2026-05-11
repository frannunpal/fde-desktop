import { describe, it, expect } from 'vitest';
import { elevationToPhase } from './renderHelpers';

describe('elevationToPhase', () => {
  // ── Night ────────────────────────────────────────────────────────────────
  describe('night (elevation < -6)', () => {
    it('should return "night" deep below horizon', () => {
      expect(elevationToPhase(-90, 0)).toBe('night');
    });

    it('should return "night" at exactly -7°', () => {
      expect(elevationToPhase(-7, 90)).toBe('night');
    });

    it('azimuth direction should not matter for deep night', () => {
      expect(elevationToPhase(-10, 0)).toBe('night');
      expect(elevationToPhase(-10, 180)).toBe('night');
      expect(elevationToPhase(-10, 270)).toBe('night');
    });
  });

  // ── Twilight ─────────────────────────────────────────────────────────────
  describe('astronomical-dawn (elevation -6 to 0, azimuth < 180)', () => {
    it('should return "astronomical-dawn" at elevation -1, azimuth 90 (east)', () => {
      expect(elevationToPhase(-1, 90)).toBe('astronomical-dawn');
    });

    it('should return "astronomical-dawn" at elevation -5, azimuth 0 (north)', () => {
      expect(elevationToPhase(-5, 0)).toBe('astronomical-dawn');
    });

    it('should return "astronomical-dawn" at elevation -6 + epsilon, azimuth 179', () => {
      expect(elevationToPhase(-5.9, 179)).toBe('astronomical-dawn');
    });
  });

  describe('dusk (elevation -6 to 0, azimuth >= 180)', () => {
    it('should return "dusk" at elevation -3, azimuth 270 (west)', () => {
      expect(elevationToPhase(-3, 270)).toBe('dusk');
    });

    it('should return "dusk" at elevation -1, azimuth 180 (south)', () => {
      expect(elevationToPhase(-1, 180)).toBe('dusk');
    });
  });

  // ── Golden hour ───────────────────────────────────────────────────────────
  describe('golden-hour (elevation 0 to 6, azimuth < 180)', () => {
    it('should return "golden-hour" at elevation 1, azimuth 45 (NE)', () => {
      expect(elevationToPhase(1, 45)).toBe('golden-hour');
    });

    it('should return "golden-hour" at elevation 0 (exactly), azimuth 90', () => {
      expect(elevationToPhase(0, 90)).toBe('golden-hour');
    });

    it('should return "golden-hour" at elevation 5.9, azimuth 100', () => {
      expect(elevationToPhase(5.9, 100)).toBe('golden-hour');
    });
  });

  describe('golden-hour-evening (elevation 0 to 6, azimuth >= 180)', () => {
    it('should return "golden-hour-evening" at elevation 2, azimuth 225 (SW)', () => {
      expect(elevationToPhase(2, 225)).toBe('golden-hour-evening');
    });

    it('should return "golden-hour-evening" at elevation 0, azimuth 180', () => {
      expect(elevationToPhase(0, 180)).toBe('golden-hour-evening');
    });
  });

  // ── Morning / Afternoon ───────────────────────────────────────────────────
  describe('morning (elevation 6 to 20, azimuth < 180)', () => {
    it('should return "morning" at elevation 10, azimuth 90', () => {
      expect(elevationToPhase(10, 90)).toBe('morning');
    });

    it('should return "morning" at elevation 6 (exactly), azimuth 45', () => {
      expect(elevationToPhase(6, 45)).toBe('morning');
    });

    it('should return "morning" at elevation 19.9, azimuth 90', () => {
      expect(elevationToPhase(19.9, 90)).toBe('morning');
    });
  });

  describe('afternoon (elevation 6 to 20, azimuth >= 180)', () => {
    it('should return "afternoon" at elevation 15, azimuth 270', () => {
      expect(elevationToPhase(15, 270)).toBe('afternoon');
    });

    it('should return "afternoon" at elevation 6, azimuth 180', () => {
      expect(elevationToPhase(6, 180)).toBe('afternoon');
    });
  });

  // ── Midday ────────────────────────────────────────────────────────────────
  describe('midday (elevation >= 20)', () => {
    it('should return "midday" at elevation 20 (boundary)', () => {
      expect(elevationToPhase(20, 90)).toBe('midday');
      expect(elevationToPhase(20, 270)).toBe('midday');
    });

    it('should return "midday" at zenith (90°)', () => {
      expect(elevationToPhase(90, 0)).toBe('midday');
    });

    it('azimuth should not matter for midday', () => {
      expect(elevationToPhase(45, 0)).toBe('midday');
      expect(elevationToPhase(45, 90)).toBe('midday');
      expect(elevationToPhase(45, 180)).toBe('midday');
      expect(elevationToPhase(45, 270)).toBe('midday');
    });
  });

  // ── Boundary values ───────────────────────────────────────────────────────
  describe('exact boundary values', () => {
    it('elevation exactly -6 should be twilight (not night)', () => {
      const phase = elevationToPhase(-6, 90);
      expect(phase).not.toBe('night');
    });

    it('elevation exactly 0 should be golden-hour zone', () => {
      const phase = elevationToPhase(0, 90);
      expect(['golden-hour', 'golden-hour-evening']).toContain(phase);
    });

    it('azimuth boundary at exactly 180 should be evening side', () => {
      expect(elevationToPhase(-3, 180)).toBe('dusk');
      expect(elevationToPhase(3, 180)).toBe('golden-hour-evening');
      expect(elevationToPhase(10, 180)).toBe('afternoon');
    });
  });
});
