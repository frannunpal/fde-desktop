import { DayNightCycleService, ATMOSPHERE_PRESETS } from './DayNightCycleService';

describe('DayNightCycleService', () => {
  describe('getAtmosphereParams', () => {
    it('returns midday params at hour 12', () => {
      // Arrange & Act
      const params = DayNightCycleService.getAtmosphereParams(12);

      // Assert — midday preset values (clear blue sky, low turbidity)
      expect(params.phase).toBe('midday');
      expect(params.turbidity).toBeCloseTo(0.8, 1);
      expect(params.rayleigh).toBeCloseTo(0.3, 1);
      expect(params.sunIntensity).toBeCloseTo(1.5, 1);
      expect(params.bloomIntensity).toBeCloseTo(0.2, 1);
      expect(params.windowEmissiveIntensity).toBeCloseTo(0, 1);
      expect(params.windowLitFraction).toBeCloseTo(0, 1);
    });

    it('returns night params at hour 0', () => {
      const params = DayNightCycleService.getAtmosphereParams(0);

      expect(params.phase).toBe('night');
      expect(params.turbidity).toBeCloseTo(2, 0);
      expect(params.windowEmissiveIntensity).toBeGreaterThan(1.5);
      expect(params.windowLitFraction).toBeGreaterThan(0.5);
    });

    it('returns night params at hour 24 (wraps to 0)', () => {
      const paramsAt0 = DayNightCycleService.getAtmosphereParams(0);
      const paramsAt24 = DayNightCycleService.getAtmosphereParams(24);

      expect(paramsAt0.phase).toBe(paramsAt24.phase);
      expect(paramsAt0.turbidity).toBeCloseTo(paramsAt24.turbidity, 5);
    });

    it('interpolates between golden-hour and morning at hour 8', () => {
      // Arrange: hour 8 is between golden-hour (7) and morning (9)
      const params = DayNightCycleService.getAtmosphereParams(8);

      // Should be between golden-hour and morning values
      const goldenHour = ATMOSPHERE_PRESETS.find(p => p.phase === 'golden-hour')!;
      const morning = ATMOSPHERE_PRESETS.find(p => p.phase === 'morning')!;

      expect(params.sunIntensity).toBeGreaterThan(goldenHour.sunIntensity);
      expect(params.sunIntensity).toBeLessThan(morning.sunIntensity);
    });

    it('sets windowEmissiveIntensity to 0 at midday', () => {
      const params = DayNightCycleService.getAtmosphereParams(12);
      expect(params.windowEmissiveIntensity).toBe(0);
    });

    it('sets windowLitFraction to 0 at noon', () => {
      const params = DayNightCycleService.getAtmosphereParams(12);
      expect(params.windowLitFraction).toBe(0);
    });

    it('has all required fields', () => {
      const params = DayNightCycleService.getAtmosphereParams(15);

      expect(params).toHaveProperty('phase');
      expect(params).toHaveProperty('turbidity');
      expect(params).toHaveProperty('rayleigh');
      expect(params).toHaveProperty('sunColor');
      expect(params).toHaveProperty('sunIntensity');
      expect(params).toHaveProperty('skyColor');
      expect(params).toHaveProperty('groundColor');
      expect(params).toHaveProperty('hemisphereIntensity');
      expect(params).toHaveProperty('bloomIntensity');
      expect(params).toHaveProperty('bloomThreshold');
      expect(params).toHaveProperty('bloomRadius');
      expect(params).toHaveProperty('fogColor');
      expect(params).toHaveProperty('fogDensity');
      expect(params).toHaveProperty('fogNear');
      expect(params).toHaveProperty('fogFar');
      expect(params).toHaveProperty('windowEmissiveColor');
      expect(params).toHaveProperty('windowEmissiveIntensity');
      expect(params).toHaveProperty('windowLitFraction');
    });
  });

  describe('getPhase', () => {
    it.each([
      [0, 'night'],
      [2, 'night'], // raw=0.4 < 0.5 → still 'night'
      [3, 'astronomical-dawn'], // raw=0.6 → approaching dawn
      [5.4, 'astronomical-dawn'],
      [6.4, 'blue-hour'],
      [7.4, 'golden-hour'],
      [10, 'morning'],
      [12, 'midday'],
      [15, 'afternoon'],
      [19.4, 'golden-hour-evening'],
      [20, 'dusk'],
      [22, 'night'],
    ] as const)('returns correct phase at hour %s', (hour, expectedPhase) => {
      expect(DayNightCycleService.getPhase(hour)).toBe(expectedPhase);
    });
  });

  describe('isSunBelowHorizon', () => {
    it('returns true at midnight', () => {
      expect(DayNightCycleService.isSunBelowHorizon(0)).toBe(true);
    });

    it('returns true at 3am', () => {
      expect(DayNightCycleService.isSunBelowHorizon(3)).toBe(true);
    });

    it('returns false at noon', () => {
      expect(DayNightCycleService.isSunBelowHorizon(12)).toBe(false);
    });

    it('returns true at 21:00', () => {
      expect(DayNightCycleService.isSunBelowHorizon(21)).toBe(true);
    });
  });

  describe('isNightTime', () => {
    it('returns true at hour 2', () => {
      expect(DayNightCycleService.isNightTime(2)).toBe(true);
    });

    it('returns false at hour 12', () => {
      expect(DayNightCycleService.isNightTime(12)).toBe(false);
    });

    it('returns true at hour 22', () => {
      expect(DayNightCycleService.isNightTime(22)).toBe(true);
    });

    it('returns false at hour 10', () => {
      expect(DayNightCycleService.isNightTime(10)).toBe(false);
    });
  });
});
