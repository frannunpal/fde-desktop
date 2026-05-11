/**
 * useDayNightCycle expanded tests
 *
 * Covers:
 *  - Pure helper functions: getDayPhaseFromTime, isNightTime, isSunBelowHorizon
 *  - DayNightCycleService: all 9 phases, interpolation, wrapping
 *  - All 9 day phases at key hours
 *  - AtmosphereParams: sky color, bloom, vignette, fog, window emissive
 *  - Phase transitions: night wrapping (23:59 → 00:00)
 */

import { describe, it, expect } from 'vitest';
import { getDayPhaseFromTime, isNightTime, isSunBelowHorizon } from './useDayNightCycle';
import {
  DayNightCycleService,
  ATMOSPHERE_PRESETS,
} from '../../Application/Services/DayNightCycleService';
import type { DayPhase } from '../../Shared/Types';

// ============================================================================
// Pure helper functions (exported from useDayNightCycle)
// ============================================================================

describe('useDayNightCycle pure helpers', () => {
  describe('getDayPhaseFromTime', () => {
    it('returns midday at 12', () => {
      expect(getDayPhaseFromTime(12)).toBe('midday');
    });

    it('returns night at 0', () => {
      expect(getDayPhaseFromTime(0)).toBe('night');
    });

    it('returns night at 23', () => {
      expect(getDayPhaseFromTime(23)).toBe('night');
    });

    it('returns golden-hour at 7.4', () => {
      expect(getDayPhaseFromTime(7.4)).toBe('golden-hour');
    });

    it('returns morning at 9', () => {
      expect(getDayPhaseFromTime(9)).toBe('morning');
    });

    it('returns afternoon at 15', () => {
      expect(getDayPhaseFromTime(15)).toBe('afternoon');
    });

    it('returns golden-hour-evening at 19', () => {
      expect(getDayPhaseFromTime(19)).toBe('golden-hour-evening');
    });

    it('returns dusk at 20', () => {
      expect(getDayPhaseFromTime(20)).toBe('dusk');
    });

    it('returns astronomical-dawn at 5', () => {
      expect(getDayPhaseFromTime(5)).toBe('astronomical-dawn');
    });

    it('returns blue-hour at 6', () => {
      expect(getDayPhaseFromTime(6)).toBe('blue-hour');
    });

    it('handles fractional hours', () => {
      expect(getDayPhaseFromTime(7.9)).toBe('golden-hour');
    });

    it('wraps hour 24 to night', () => {
      expect(getDayPhaseFromTime(24)).toBe('night');
    });

    it('handles negative hours by wrapping', () => {
      // -1 % 24 = -1 in JS, but getAtmosphereParams normalizes it
      expect(getDayPhaseFromTime(-1)).toBe('night');
    });
  });

  describe('isNightTime', () => {
    it('returns true at 2am', () => {
      expect(isNightTime(2)).toBe(true);
    });

    it('returns false at noon', () => {
      expect(isNightTime(12)).toBe(false);
    });

    it('returns true at 22', () => {
      expect(isNightTime(22)).toBe(true);
    });

    it('returns false at 6 (boundary: night ends)', () => {
      expect(isNightTime(6)).toBe(false);
    });

    it('returns false at 19:59 (boundary: night starts at 20)', () => {
      expect(isNightTime(19.99)).toBe(false);
    });

    it('returns true at 20 (boundary: night starts)', () => {
      expect(isNightTime(20)).toBe(true);
    });
  });

  describe('isSunBelowHorizon', () => {
    it('returns true at midnight', () => {
      expect(isSunBelowHorizon(0)).toBe(true);
    });

    it('returns false at midday', () => {
      expect(isSunBelowHorizon(12)).toBe(false);
    });

    it('returns true at 21:00', () => {
      expect(isSunBelowHorizon(21)).toBe(true);
    });

    it('returns false at 6:30 (boundary: sun rises)', () => {
      expect(isSunBelowHorizon(6.5)).toBe(false);
    });

    it('returns true at 6:29 (boundary: sun rises at 6.5)', () => {
      expect(isSunBelowHorizon(6.29)).toBe(true);
    });

    it('returns false at 6:30 (boundary: sun rises)', () => {
      expect(isSunBelowHorizon(6.5)).toBe(false);
    });

    it('returns false at 19:29 (boundary: sun sets at 19.5)', () => {
      expect(isSunBelowHorizon(19.29)).toBe(false);
    });

    it('returns true at 19:30 (boundary: sun sets)', () => {
      expect(isSunBelowHorizon(19.5)).toBe(true);
    });
  });
});

// ============================================================================
// DayNightCycleService — full phase coverage
// ============================================================================

describe('DayNightCycleService', () => {
  const _allPhases: DayPhase[] = [
    'night',
    'astronomical-dawn',
    'blue-hour',
    'golden-hour',
    'morning',
    'midday',
    'afternoon',
    'golden-hour-evening',
    'dusk',
  ];

  describe('getAtmosphereParams', () => {
    it('returns midnight (night) atmosphere', () => {
      const params = DayNightCycleService.getAtmosphereParams(0);
      expect(params.phase).toBe('night');
      expect(params.turbidity).toBeCloseTo(2, 1);
      expect(params.rayleigh).toBeCloseTo(0.1, 1);
      expect(params.sunIntensity).toBeCloseTo(0, 1);
      expect(params.hemisphereIntensity).toBeLessThan(0.1);
      expect(params.bloomIntensity).toBeGreaterThan(1);
      expect(params.vignetteIntensity).toBeGreaterThan(0.5);
    });

    it('returns midday atmosphere', () => {
      const params = DayNightCycleService.getAtmosphereParams(12);
      expect(params.phase).toBe('midday');
      expect(params.turbidity).toBeLessThan(1); // very clear
      expect(params.rayleigh).toBeLessThan(1); // blue sky
      expect(params.sunIntensity).toBeGreaterThan(1); // bright sun
      expect(params.bloomIntensity).toBeLessThan(0.5); // minimal bloom
      expect(params.vignetteIntensity).toBeLessThan(0.3);
    });

    it('returns golden-hour atmosphere', () => {
      const params = DayNightCycleService.getAtmosphereParams(7);
      expect(params.phase).toBe('golden-hour');
      expect(params.turbidity).toBeGreaterThan(5); // hazy
      expect(params.rayleigh).toBeGreaterThan(1); // warm
      expect(params.sunColor).toMatch(/^#ff/); // warm red/orange
    });

    it('returns morning atmosphere', () => {
      const params = DayNightCycleService.getAtmosphereParams(9);
      expect(params.phase).toBe('morning');
      expect(params.turbidity).toBeLessThan(2);
      expect(params.sunIntensity).toBeGreaterThan(1);
    });

    it('returns afternoon atmosphere', () => {
      const params = DayNightCycleService.getAtmosphereParams(17);
      expect(params.phase).toBe('afternoon');
      expect(params.turbidity).toBeLessThan(2);
    });

    it('returns dusk atmosphere', () => {
      const params = DayNightCycleService.getAtmosphereParams(20);
      expect(params.phase).toBe('dusk');
      expect(params.hemisphereIntensity).toBeLessThan(0.1);
      expect(params.bloomIntensity).toBeGreaterThan(0.8);
    });

    it('returns astronomical-dawn atmosphere at 5', () => {
      const params = DayNightCycleService.getAtmosphereParams(5);
      expect(params.phase).toBe('astronomical-dawn');
      expect(params.hemisphereIntensity).toBeLessThan(0.1);
    });

    it('returns blue-hour atmosphere at 6', () => {
      const params = DayNightCycleService.getAtmosphereParams(6);
      expect(params.phase).toBe('blue-hour');
      expect(params.turbidity).toBeGreaterThan(1);
    });

    it('returns golden-hour-evening at 19', () => {
      const params = DayNightCycleService.getAtmosphereParams(19);
      expect(params.phase).toBe('golden-hour-evening');
      expect(params.turbidity).toBeGreaterThan(5);
    });
  });

  describe('phase transitions — wrapping at midnight', () => {
    it('wraps hour 23.9 → night → 0 (night)', () => {
      const paramsBefore = DayNightCycleService.getAtmosphereParams(23.9);
      const paramsAfter = DayNightCycleService.getAtmosphereParams(0);
      expect(paramsBefore.phase).toBe('night');
      expect(paramsAfter.phase).toBe('night');
    });

    it('wraps hour 24 to night', () => {
      const params = DayNightCycleService.getAtmosphereParams(24);
      expect(params.phase).toBe('night');
    });

    it('handles negative hour -1 as night', () => {
      const params = DayNightCycleService.getAtmosphereParams(-1);
      expect(params.phase).toBe('night');
    });
  });

  describe('interpolation — atmospheric values change smoothly', () => {
    it('turbidity interpolates between midnight and midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);
      const noonish = DayNightCycleService.getAtmosphereParams(6); // blue hour

      expect(midnight.turbidity).toBeGreaterThan(midday.turbidity);
      expect(noonish.turbidity).toBeGreaterThan(midday.turbidity); // more haze than midday
    });

    it('bloomIntensity is high at night, low at midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.bloomIntensity).toBeGreaterThan(midday.bloomIntensity);
    });

    it('vignetteIntensity is high at night, low at midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.vignetteIntensity).toBeGreaterThan(midday.vignetteIntensity);
    });

    it('toneMappingExposure is lower at night, normal at midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.toneMappingExposure).toBeLessThan(midday.toneMappingExposure);
    });

    it('fogDensity is higher at night, lower at midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.fogDensity).toBeGreaterThan(midday.fogDensity);
    });

    it('windowEmissiveIntensity is high at night, zero during day', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.windowEmissiveIntensity).toBeGreaterThan(1);
      expect(midday.windowEmissiveIntensity).toBe(0);
    });

    it('hemisphereIntensity is low at night, high at midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.hemisphereIntensity).toBeLessThan(midday.hemisphereIntensity);
    });

    it('sunIntensity peaks at midday', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midday.sunIntensity).toBeGreaterThan(midnight.sunIntensity);
      expect(midday.sunIntensity).toBeGreaterThan(1);
    });
  });

  describe('color interpolation — sky/ground/fog colors', () => {
    it('skyColor is dark blue at night', () => {
      const params = DayNightCycleService.getAtmosphereParams(0);
      expect(params.skyColor).toMatch(/^#[0-2][0-2][0-4][0-4][0-4][0-9]/); // very dark blue
    });

    it('skyColor is sky blue at midday', () => {
      const params = DayNightCycleService.getAtmosphereParams(12);
      expect(params.skyColor).toMatch(/^#8[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]$/); // #87ceeb - sky blue
    });

    it('groundColor is warm brownish at night', () => {
      const params = DayNightCycleService.getAtmosphereParams(0);
      expect(params.groundColor).toMatch(/^#[0-5]/); // dark
    });

    it('fogColor matches the atmosphere at each phase', () => {
      const midnight = DayNightCycleService.getAtmosphereParams(0);
      const midday = DayNightCycleService.getAtmosphereParams(12);

      expect(midnight.fogColor).toMatch(/^#[0-9a-f]+$/);
      expect(midday.fogColor).toMatch(/^#[0-9a-f]+$/);
      expect(midnight.fogColor).not.toBe(midday.fogColor);
    });

    it('sunColor is white at midday, warm at golden hour', () => {
      const midday = DayNightCycleService.getAtmosphereParams(12);
      const golden = DayNightCycleService.getAtmosphereParams(7);

      expect(midday.sunColor).toBe('#ffffff');
      expect(golden.sunColor).not.toBe('#ffffff');
    });
  });

  describe('getPhase', () => {
    it('wraps 0 → 24 → 0 as night', () => {
      expect(DayNightCycleService.getPhase(0)).toBe('night');
      expect(DayNightCycleService.getPhase(24)).toBe('night');
      expect(DayNightCycleService.getPhase(48)).toBe('night'); // 48 % 24 = 0 → night
    });

    it('returns all 9 phases', () => {
      const hours = [0, 5, 6, 7, 9, 12, 17, 19, 20];
      const phases = hours.map(h => DayNightCycleService.getPhase(h));
      expect(phases).toContain('night'); // 0
      expect(phases).toContain('astronomical-dawn'); // 5
      expect(phases).toContain('blue-hour'); // 6
      expect(phases).toContain('golden-hour'); // 7
      expect(phases).toContain('morning'); // 9
      expect(phases).toContain('midday'); // 12
      expect(phases).toContain('afternoon'); // 17
      expect(phases).toContain('golden-hour-evening'); // 19
      expect(phases).toContain('dusk'); // 20
    });
  });

  describe('isSunBelowHorizon', () => {
    it('sun is below horizon at night', () => {
      expect(DayNightCycleService.isSunBelowHorizon(0)).toBe(true);
      expect(DayNightCycleService.isSunBelowHorizon(23)).toBe(true);
    });

    it('sun is above horizon during day', () => {
      expect(DayNightCycleService.isSunBelowHorizon(12)).toBe(false);
      expect(DayNightCycleService.isSunBelowHorizon(9)).toBe(false);
    });

    it('sun rises around 6:30, sets around 19:30', () => {
      expect(DayNightCycleService.isSunBelowHorizon(6.29)).toBe(true);
      expect(DayNightCycleService.isSunBelowHorizon(6.5)).toBe(false);
      expect(DayNightCycleService.isSunBelowHorizon(19.49)).toBe(false);
      expect(DayNightCycleService.isSunBelowHorizon(19.51)).toBe(true);
    });
  });

  describe('isNightTime', () => {
    it('is night in deep night hours', () => {
      expect(DayNightCycleService.isNightTime(0)).toBe(true);
      expect(DayNightCycleService.isNightTime(4)).toBe(true);
      expect(DayNightCycleService.isNightTime(22)).toBe(true);
      expect(DayNightCycleService.isNightTime(23.5)).toBe(true);
    });

    it('is not night during day hours', () => {
      expect(DayNightCycleService.isNightTime(9)).toBe(false);
      expect(DayNightCycleService.isNightTime(12)).toBe(false);
      expect(DayNightCycleService.isNightTime(17)).toBe(false);
    });

    it('is night during early morning (before 6)', () => {
      expect(DayNightCycleService.isNightTime(5.99)).toBe(true);
    });

    it('is night starting at 20:00', () => {
      expect(DayNightCycleService.isNightTime(20)).toBe(true);
      expect(DayNightCycleService.isNightTime(20.01)).toBe(true);
    });
  });

  describe('fogNear and fogFar are fixed (not interpolated)', () => {
    it('fogNear is always 50', () => {
      for (const hour of [0, 6, 12, 19, 23]) {
        expect(DayNightCycleService.getAtmosphereParams(hour).fogNear).toBe(50);
      }
    });

    it('fogFar is always 800', () => {
      for (const hour of [0, 6, 12, 19, 23]) {
        expect(DayNightCycleService.getAtmosphereParams(hour).fogFar).toBe(800);
      }
    });
  });

  describe('window light — night vs day', () => {
    it('windows are lit at night (high fraction, high intensity)', () => {
      const params = DayNightCycleService.getAtmosphereParams(0);
      expect(params.windowLitFraction).toBeGreaterThan(0.5);
      expect(params.windowEmissiveIntensity).toBeGreaterThan(1);
    });

    it('windows are off during day (zero fraction, zero intensity)', () => {
      const params = DayNightCycleService.getAtmosphereParams(12);
      expect(params.windowLitFraction).toBe(0);
      expect(params.windowEmissiveIntensity).toBe(0);
    });

    it('windows partially lit at dusk', () => {
      const params = DayNightCycleService.getAtmosphereParams(20);
      expect(params.windowLitFraction).toBeGreaterThan(0);
      expect(params.windowEmissiveIntensity).toBeGreaterThan(0);
    });
  });

  describe('easeInOutCubic interpolation — smooth transitions', () => {
    it('midpoint between two presets uses easeInOutCubic', () => {
      // At 6.5 (midpoint between 6=blue-hour and 7=golden-hour)
      const params = DayNightCycleService.getAtmosphereParams(6.5);
      // Should be somewhere between blue hour and golden hour
      expect(params.phase).toMatch(/blue-hour|golden-hour/);
      expect(params.turbidity).toBeGreaterThan(1);
      expect(params.turbidity).toBeLessThan(10);
    });
  });
});

// ============================================================================
// ATMOSPHERE_PRESETS — sanity checks on raw data
// ============================================================================

describe('ATMOSPHERE_PRESETS', () => {
  it('has 9 presets', () => {
    expect(ATMOSPHERE_PRESETS).toHaveLength(9);
  });

  it('every preset has unique hour', () => {
    const hours = ATMOSPHERE_PRESETS.map(p => p.hour);
    const unique = new Set(hours);
    expect(unique.size).toBe(ATMOSPHERE_PRESETS.length);
  });

  it('every preset hour is in ascending order', () => {
    for (let i = 1; i < ATMOSPHERE_PRESETS.length; i++) {
      expect(ATMOSPHERE_PRESETS[i].hour).toBeGreaterThan(ATMOSPHERE_PRESETS[i - 1].hour);
    }
  });

  it('every preset hour is within [0, 24)', () => {
    for (const preset of ATMOSPHERE_PRESETS) {
      expect(preset.hour).toBeGreaterThanOrEqual(0);
      expect(preset.hour).toBeLessThan(24);
    }
  });

  it('every preset has valid phase', () => {
    const validPhases: DayPhase[] = [
      'night',
      'astronomical-dawn',
      'blue-hour',
      'golden-hour',
      'morning',
      'midday',
      'afternoon',
      'golden-hour-evening',
      'dusk',
    ];
    for (const preset of ATMOSPHERE_PRESETS) {
      expect(validPhases).toContain(preset.phase);
    }
  });

  it('numeric fields are within valid ranges', () => {
    for (const preset of ATMOSPHERE_PRESETS) {
      expect(preset.turbidity).toBeGreaterThan(0);
      expect(preset.rayleigh).toBeGreaterThan(0);
      expect(preset.mieCoefficient).toBeGreaterThanOrEqual(0);
      expect(preset.mieDirectionalG).toBeGreaterThanOrEqual(0);
      expect(preset.mieDirectionalG).toBeLessThanOrEqual(1);
      expect(preset.hemisphereIntensity).toBeGreaterThan(0);
      expect(preset.bloomIntensity).toBeGreaterThanOrEqual(0);
      expect(preset.bloomThreshold).toBeGreaterThan(0);
      expect(preset.bloomThreshold).toBeLessThanOrEqual(1);
      expect(preset.vignetteIntensity).toBeGreaterThanOrEqual(0);
      expect(preset.toneMappingExposure).toBeGreaterThan(0);
      expect(preset.toneMappingWhitePoint).toBeGreaterThan(0);
      expect(preset.fogDensity).toBeGreaterThanOrEqual(0);
    }
  });
});
