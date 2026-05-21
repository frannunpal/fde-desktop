/**
 * SunCalculationService tests
 *
 * Reference values verified against NOAA Solar Calculator and SunCalc.net:
 *   https://www.suncalc.org/
 *   https://gml.noaa.gov/grad/solcalc/
 *
 * Convention:
 *   - Azimuth: 0°=North, 90°=East, 180°=South, 270°=West (navigational)
 *   - Elevation/altitude: positive = above horizon, negative = below
 *   - getSunDirection returns unit vector FROM scene TOWARDS sun
 *     → Y>0 when sun is above horizon, Y<0 when below
 */

import { SunCalculationService, DEFAULT_COORDS } from './SunCalculationService';

// ── Reference data ──────────────────────────────────────────────────────────
//
// All times are passed as Date objects constructed in LOCAL time.
// SunCalc.js expects a JS Date — it uses the UTC timestamp internally.
// We construct dates with UTC to avoid local-timezone contamination in CI.
//
// Tolerance notes:
//   ±3° for azimuth/elevation is generous enough to survive minor refraction
//   differences between tools while still catching the wrong-sign / wrong-quadrant
//   bugs that motivated this rewrite.

const MADRID = { lat: 40.4168, lon: -3.7038 };
const VALENCIA = DEFAULT_COORDS; // lat: 39.4699, lon: -0.3763
const _REYKJAVIK = { lat: 64.1265, lon: -21.8174 }; // high latitude, late-setting sun

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Build a UTC Date for a given local solar-time approximation.
 * We pass the hour directly as UTC — good enough for asserting sign/quadrant. */
function utcDate(year: number, month0: number, day: number, utcHour: number): Date {
  return new Date(Date.UTC(year, month0, day, Math.floor(utcHour), (utcHour % 1) * 60, 0, 0));
}

function vecLength(v: [number, number, number]): number {
  return Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('SunCalculationService', () => {
  const service = new SunCalculationService();

  // ── getPosition ─────────────────────────────────────────────────────────

  describe('getPosition', () => {
    it('Valencia summer solstice solar noon: elevation ~74°, azimuth ~177° (South)', () => {
      // Solar noon UTC for Valencia (lon≈-0.38) ≈ 12:04 UTC on 21 Jun
      // SunCalc reference: altitude ≈ 73.95°, azimuth ≈ 177°
      const date = utcDate(2026, 5, 21, 12);
      const pos = service.getPosition(VALENCIA, date);

      expect(pos.altitude).toBeGreaterThan(70);
      expect(pos.altitude).toBeLessThan(80);
      // At summer solar noon in Northern hemisphere, sun is due South
      expect(pos.azimuth).toBeGreaterThan(165);
      expect(pos.azimuth).toBeLessThan(195);
    });

    it('Madrid winter solstice solar noon: elevation ~26°, azimuth ~180°', () => {
      // NOAA reference: Madrid 21 Dec solar noon ≈ 12:12 UTC, altitude ≈ 26.4°
      const date = utcDate(2025, 11, 21, 12.2);
      const pos = service.getPosition(MADRID, date);

      expect(pos.altitude).toBeGreaterThan(20);
      expect(pos.altitude).toBeLessThan(33);
      expect(pos.azimuth).toBeGreaterThan(170);
      expect(pos.azimuth).toBeLessThan(195);
    });

    it('Valencia at sunrise: elevation near 0°, azimuth ~65–75° (East-ish)', () => {
      // Sunrise on summer solstice in Valencia ≈ 04:22 UTC (SunCalc.net)
      const date = utcDate(2026, 5, 21, 4.37);
      const pos = service.getPosition(VALENCIA, date);

      expect(pos.altitude).toBeGreaterThan(-3);
      expect(pos.altitude).toBeLessThan(5);
      // Azimuth at midsummer sunrise is NE, roughly 60–75°
      expect(pos.azimuth).toBeGreaterThan(50);
      expect(pos.azimuth).toBeLessThan(90);
    });

    it('Valencia at sunset: elevation near 0°, azimuth ~285–300° (West-ish)', () => {
      // Sunset on summer solstice in Valencia ≈ 19:38 UTC (SunCalc.net)
      const date = utcDate(2026, 5, 21, 19.63);
      const pos = service.getPosition(VALENCIA, date);

      expect(pos.altitude).toBeGreaterThan(-3);
      expect(pos.altitude).toBeLessThan(5);
      // Midsummer sunset is NW, roughly 285–305°
      expect(pos.azimuth).toBeGreaterThan(270);
      expect(pos.azimuth).toBeLessThan(315);
    });

    it('Valencia at midnight: sun clearly below horizon (altitude < -20°)', () => {
      const date = utcDate(2026, 5, 21, 0);
      const pos = service.getPosition(VALENCIA, date);
      expect(pos.altitude).toBeLessThan(-20);
    });

    it('returns azimuth in [0, 360) range', () => {
      const hours = [0, 4, 6, 9, 12, 15, 18, 21, 23];
      const date = utcDate(2026, 5, 21, 0);
      for (const h of hours) {
        const d = utcDate(2026, 5, 21, h);
        const { azimuth } = service.getPosition(VALENCIA, d);
        expect(azimuth).toBeGreaterThanOrEqual(0);
        expect(azimuth).toBeLessThan(360);
        void date;
      }
    });
  });

  // ── getSunPosition3D ─────────────────────────────────────────────────────

  describe('getSunPosition3D', () => {
    it('Y > 0 when sun above horizon (noon)', () => {
      const date = utcDate(2026, 5, 21, 11.5);
      const pos = service.getSunPosition3D(VALENCIA, date);
      expect(pos.y).toBeGreaterThan(0);
    });

    it('Y < 0 when sun below horizon (midnight)', () => {
      const date = utcDate(2026, 5, 21, 0);
      const pos = service.getSunPosition3D(VALENCIA, date);
      expect(pos.y).toBeLessThan(0);
    });

    it('vector magnitude equals distance parameter', () => {
      const date = utcDate(2026, 5, 21, 11.5);
      for (const d of [100, 500, 40000]) {
        const { x, y, z } = service.getSunPosition3D(VALENCIA, date, d);
        const len = Math.sqrt(x ** 2 + y ** 2 + z ** 2);
        expect(len).toBeCloseTo(d, 0);
      }
    });

    it('noon sun points mostly South (negative Z in standard ENU convention)', () => {
      // In the formula: x = cos(alt)*sin(az), z = cos(alt)*cos(az)
      // At azimuth=180° (South): sin(180°)=0, cos(180°)=-1 → x≈0, z<0
      const date = utcDate(2026, 5, 21, 11.5);
      const pos = service.getSunPosition3D(VALENCIA, date, 1);
      // x should be near zero (South is not East or West)
      expect(Math.abs(pos.x)).toBeLessThan(0.2);
      // z should be negative (cos(180°) = -1)
      expect(pos.z).toBeLessThan(0);
    });
  });

  // ── getSunAnglesFromTimeOfDayAndCoords ───────────────────────────────────

  describe('getSunAnglesFromTimeOfDayAndCoords (static)', () => {
    it('noon elevation is large and positive for summer in Valencia', () => {
      const date = utcDate(2026, 5, 21, 0);
      // timeOfDay=12 → utcHour≈12.025 → alt≈74° (true solar noon for Valencia lon≈-0.38)
      const { elevation } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
        12,
        VALENCIA,
        date,
      );
      expect(elevation).toBeGreaterThan(65);
    });

    it('midnight elevation is clearly negative', () => {
      const date = utcDate(2026, 5, 21, 0);
      const { elevation } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
        0,
        VALENCIA,
        date,
      );
      expect(elevation).toBeLessThan(-10);
    });

    it('azimuth increases monotonically morning → evening (East → South → West)', () => {
      const date = utcDate(2026, 5, 21, 0);
      const hours = [7, 9, 11, 13, 15, 17, 19];
      const azimuths = hours.map(
        h => SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(h, VALENCIA, date).azimuth,
      );
      for (let i = 1; i < azimuths.length; i++) {
        expect(azimuths[i]).toBeGreaterThan(azimuths[i - 1]);
      }
    });

    it('azimuth is in [0, 360) for all hours of the day', () => {
      const date = utcDate(2026, 5, 21, 0);
      for (let h = 0; h < 24; h++) {
        const { azimuth } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
          h,
          VALENCIA,
          date,
        );
        expect(azimuth).toBeGreaterThanOrEqual(0);
        expect(azimuth).toBeLessThan(360);
      }
    });

    it('solar noon azimuth is near 180° (South) in Northern hemisphere', () => {
      // Valencia solar noon: timeOfDay=12 → utcHour≈12.025 → alt≈74°, az≈179°
      const date = utcDate(2026, 5, 21, 0);
      const { azimuth, elevation } = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
        12,
        VALENCIA,
        date,
      );
      expect(elevation).toBeGreaterThan(0); // must be daytime
      expect(azimuth).toBeGreaterThan(165);
      expect(azimuth).toBeLessThan(200);
    });

    it('longitude offset is applied correctly: same wall-clock time yields different UTC', () => {
      // Madrid (lon -3.7) and Valencia (lon -0.38) at the same "local solar time" 12:00
      // should yield close but slightly different azimuths (different true solar times).
      const date = utcDate(2026, 3, 15, 0); // spring, not equinox edge-case
      const madridNoon = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(12, MADRID, date);
      const valencNoon = SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(
        12,
        VALENCIA,
        date,
      );
      // Both should be roughly Southern (within ±30°)
      expect(madridNoon.azimuth).toBeGreaterThan(150);
      expect(madridNoon.azimuth).toBeLessThan(215);
      expect(valencNoon.azimuth).toBeGreaterThan(150);
      expect(valencNoon.azimuth).toBeLessThan(215);
      // Madrid local solar noon is later in UTC than Valencia (further West)
      // so at the same timeOfDay, Madrid sun should be slightly lower in the sky
      // (it hasn't reached true solar noon yet) — not asserting exact diff, just sign check
      expect(madridNoon.elevation).toBeGreaterThan(0);
      expect(valencNoon.elevation).toBeGreaterThan(0);
    });
  });

  // ── getSunDirection ──────────────────────────────────────────────────────

  describe('getSunDirection (static)', () => {
    it('returns unit-length vector for various azimuth/elevation combinations', () => {
      const cases: [number, number][] = [
        [180, 73], // Valencia summer noon
        [180, 26], // Madrid winter noon
        [90, 10], // morning low sun
        [270, 5], // evening low sun
        [180, 0], // exactly at horizon
        [45, 75], // high NE sun
        [180, -10], // below horizon
      ];
      for (const [az, el] of cases) {
        const v = SunCalculationService.getSunDirection(az, el);
        expect(vecLength(v)).toBeCloseTo(1, 5);
      }
    });

    it('Y component is positive when sun above horizon (elevation > 0)', () => {
      // Y = cos(polarAngle) = cos(90° - elevation) = sin(elevation)
      // For elevation > 0°: sin(elevation) > 0 → Y > 0
      for (const el of [5, 26, 50, 73, 89]) {
        const [, y] = SunCalculationService.getSunDirection(180, el);
        expect(y).toBeGreaterThan(0);
      }
    });

    it('Y component is negative when sun below horizon (elevation < 0)', () => {
      for (const el of [-5, -20, -45]) {
        const [, y] = SunCalculationService.getSunDirection(180, el);
        expect(y).toBeLessThan(0);
      }
    });

    it('Y = 0 when elevation = 0° (sun at horizon)', () => {
      const [, y] = SunCalculationService.getSunDirection(180, 0);
      expect(y).toBeCloseTo(0, 5);
    });

    it('Y increases monotonically with elevation', () => {
      const elevations = [-10, 0, 10, 30, 50, 70, 89];
      const ys = elevations.map(el => SunCalculationService.getSunDirection(180, el)[1]);
      for (let i = 1; i < ys.length; i++) {
        expect(ys[i]).toBeGreaterThan(ys[i - 1]);
      }
    });

    it('south-facing sun (azimuth 180°) has X ≈ 0', () => {
      // sin(180°) = 0 → X term vanishes
      for (const el of [10, 45, 73]) {
        const [x] = SunCalculationService.getSunDirection(180, el);
        expect(Math.abs(x)).toBeCloseTo(0, 4);
      }
    });

    it('east-facing sun (azimuth 90°) has Z ≈ 0 and X > 0', () => {
      // cos(90°) = 0 → Z term vanishes; sin(90°) = 1 → X = sin(polarAngle) > 0
      const [x, , z] = SunCalculationService.getSunDirection(90, 30);
      expect(Math.abs(z)).toBeCloseTo(0, 4);
      expect(x).toBeGreaterThan(0);
    });

    it('Valencia summer noon direction: mostly upward (Y > 0.9)', () => {
      // At elevation ≈ 73°: sin(73°) ≈ 0.956
      const [, y] = SunCalculationService.getSunDirection(180, 73);
      expect(y).toBeGreaterThan(0.9);
    });

    it('Madrid winter noon direction: Y ≈ sin(26°) ≈ 0.44', () => {
      const [, y] = SunCalculationService.getSunDirection(180, 26);
      expect(y).toBeCloseTo(Math.sin((26 * Math.PI) / 180), 3);
    });

    it('no elevation clamping: 5° and 80° give distinct Y values', () => {
      const [, y5] = SunCalculationService.getSunDirection(180, 5);
      const [, y80] = SunCalculationService.getSunDirection(180, 80);
      expect(y80 - y5).toBeGreaterThan(0.5);
    });
  });

  // ── getSunPositionFromTimeOfDay ──────────────────────────────────────────

  describe('getSunPositionFromTimeOfDay (static) — parabolic arc fallback', () => {
    it('Y > 0 at noon (hour=12)', () => {
      const [, y] = SunCalculationService.getSunPositionFromTimeOfDay(12);
      expect(y).toBeGreaterThan(0);
    });

    it('Y < 0 at midnight (hour=0)', () => {
      const [, y] = SunCalculationService.getSunPositionFromTimeOfDay(0);
      expect(y).toBeLessThan(0);
    });

    it('Y < 0 after sunset (hour=22)', () => {
      const [, y] = SunCalculationService.getSunPositionFromTimeOfDay(22);
      expect(y).toBeLessThan(0);
    });

    it('returns SCALE=40000 magnitude for Three.js Sky shader', () => {
      for (const h of [6, 9, 12, 15, 19]) {
        const v = SunCalculationService.getSunPositionFromTimeOfDay(h);
        expect(vecLength(v)).toBeCloseTo(40000, 0);
      }
    });

    it('Y is maximum at hour=13 (peak of parabola between 6–20h arc)', () => {
      // The arc peaks at t=0.5 → hour = 6 + 0.5*14 = 13
      const [, y12] = SunCalculationService.getSunPositionFromTimeOfDay(12);
      const [, y13] = SunCalculationService.getSunPositionFromTimeOfDay(13);
      const [, y14] = SunCalculationService.getSunPositionFromTimeOfDay(14);
      expect(y13).toBeGreaterThan(y12);
      expect(y13).toBeGreaterThan(y14);
    });
  });

  // ── getHourFromDate ──────────────────────────────────────────────────────

  describe('getHourFromDate', () => {
    it('extracts integer hour correctly', () => {
      const date = new Date(2026, 0, 1, 10, 0, 0);
      expect(service.getHourFromDate(date)).toBeCloseTo(10, 3);
    });

    it('extracts fractional hour correctly (14:30 → 14.5)', () => {
      const date = new Date(2026, 0, 1, 14, 30, 0);
      expect(service.getHourFromDate(date)).toBeCloseTo(14.5, 2);
    });

    it('extracts seconds as fractional hour (10:00:30 → 10 + 30/3600)', () => {
      const date = new Date(2026, 0, 1, 10, 0, 30);
      expect(service.getHourFromDate(date)).toBeCloseTo(10 + 30 / 3600, 4);
    });
  });

  // ── lerpColor ───────────────────────────────────────────────────────────

  describe('lerpColor (static)', () => {
    it('t=0 returns a', () => {
      expect(SunCalculationService.lerpColor('#000000', '#ffffff', 0)).toBe('#000000');
    });

    it('t=1 returns b', () => {
      expect(SunCalculationService.lerpColor('#000000', '#ffffff', 1)).toBe('#ffffff');
    });

    it('t=0.5 returns midpoint', () => {
      const mid = SunCalculationService.lerpColor('#000000', '#ffffff', 0.5);
      // midpoint of 0 and 255 = 127 or 128 due to rounding
      expect(mid).toMatch(/^#(7f|80)(7f|80)(7f|80)$/);
    });

    it('rejects invalid hex and returns fallback', () => {
      const result = SunCalculationService.lerpColor('red', '#ffffff', 0.5);
      expect(result).toBe('#ffffff'); // t >= 0.5 → return b
    });
  });

  // ── getSunColor ──────────────────────────────────────────────────────────

  describe('getSunColor (static)', () => {
    it('returns dark-ish color at night (altitude < -6)', () => {
      const color = SunCalculationService.getSunColor(-20);
      // Deep night → dark blue #1a2244
      expect(color).toBe('#1a2244');
    });

    it('returns warm orange-ish at golden hour (altitude ≈ 3)', () => {
      const color = SunCalculationService.getSunColor(3);
      // Should be between #ff9944 and #ffee88 — red channel high
      const r = parseInt(color.slice(1, 3), 16);
      expect(r).toBeGreaterThan(200);
    });

    it('returns near-white at midday (altitude 73°)', () => {
      const color = SunCalculationService.getSunColor(73);
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      // All channels high → near white
      expect(r).toBeGreaterThan(200);
      expect(g).toBeGreaterThan(200);
      expect(b).toBeGreaterThan(200);
    });
  });
});
