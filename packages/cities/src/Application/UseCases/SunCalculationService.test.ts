import { SunCalculationService, DEFAULT_COORDS } from './SunCalculationService';

describe('SunCalculationService', () => {
  const service = new SunCalculationService();

  describe('getPosition', () => {
    it('returns sun above horizon at noon in summer (Valencia)', () => {
      // Arrange: June 21 at solar noon in Valencia
      const date = new Date(2026, 5, 21, 12, 0, 0);

      // Act
      const pos = service.getPosition(DEFAULT_COORDS, date);

      // Assert
      expect(pos.altitude).toBeGreaterThan(50); // ~59° with current SunCalc model for Valencia summer
      expect(pos.azimuth).toBeGreaterThan(100); // East of South in summer (sun tilts north)
    });

    it('returns sun below horizon at midnight', () => {
      const date = new Date(2026, 5, 21, 0, 0, 0);
      const pos = service.getPosition(DEFAULT_COORDS, date);
      expect(pos.altitude).toBeLessThan(0);
    });
  });

  describe('getSunPosition3D', () => {
    it('returns Y > 0 when sun is above horizon', () => {
      const date = new Date(2026, 5, 21, 12, 0, 0);
      const pos = service.getSunPosition3D(DEFAULT_COORDS, date);
      expect(pos.y).toBeGreaterThan(0);
    });

    it('returns distance of approximately 500 from origin', () => {
      const date = new Date(2026, 5, 21, 12, 0, 0);
      const pos = service.getSunPosition3D(DEFAULT_COORDS, date, 500);
      const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y + pos.z * pos.z);
      expect(dist).toBeCloseTo(500, 0);
    });
  });

  describe('getSunPositionFromTimeOfDay (static)', () => {
    it('returns sun above horizon at noon', () => {
      const [x, y, z] = SunCalculationService.getSunPositionFromTimeOfDay(12);
      expect(y).toBeGreaterThan(0);
      // Returns SCALED position (40000) for Three.js Sky shader
      const len = Math.sqrt(x * x + y * y + z * z);
      expect(len).toBeCloseTo(40000, 0);
    });

    it('returns sun below horizon at midnight', () => {
      const [, y] = SunCalculationService.getSunPositionFromTimeOfDay(0);
      expect(y).toBeLessThan(0);
    });

    it('returns sun below horizon at 22:00', () => {
      const [, y] = SunCalculationService.getSunPositionFromTimeOfDay(22);
      expect(y).toBeLessThan(0);
    });

    it('returns scaled vector for Three.js Sky shader', () => {
      for (const hour of [6, 9, 12, 15, 19]) {
        const [x, y, z] = SunCalculationService.getSunPositionFromTimeOfDay(hour);
        const len = Math.sqrt(x * x + y * y + z * z);
        expect(len).toBeCloseTo(40000, 0);
      }
    });
  });

  describe('getHourFromDate', () => {
    it('extracts decimal hour correctly', () => {
      const date = new Date(2026, 0, 1, 14, 30, 0);
      expect(service.getHourFromDate(date)).toBeCloseTo(14.5, 2);
    });
  });
});
