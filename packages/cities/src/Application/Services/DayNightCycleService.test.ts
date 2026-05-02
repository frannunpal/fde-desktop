import { describe, it, expect } from 'vitest'
import { DayNightCycleService, ATMOSPHERE_PRESETS, PHASE_INFO } from './DayNightCycleService'
import type { DayPhase } from '../../Shared/Types/scene3d'

describe('DayNightCycleService', () => {
  describe('ATMOSPHERE_PRESETS', () => {
    it('should have 9 presets for key hours', () => {
      expect(ATMOSPHERE_PRESETS).toHaveLength(9)
    })

    it('should have presets in chronological order', () => {
      const hours = ATMOSPHERE_PRESETS.map(p => p.hour)
      for (let i = 1; i < hours.length; i++) {
        expect(hours[i]).toBeGreaterThan(hours[i - 1])
      }
    })

    it('should cover full 24-hour range', () => {
      const firstHour = ATMOSPHERE_PRESETS[0].hour
      const lastHour = ATMOSPHERE_PRESETS[ATMOSPHERE_PRESETS.length - 1].hour
      expect(firstHour).toBe(0) // Night
      expect(lastHour).toBe(20) // Dusk
    })
  })

  describe('PHASE_INFO', () => {
    it('should have info for all phases', () => {
      const phases: DayPhase[] = [
        'night', 'astronomical-dawn', 'blue-hour', 'golden-hour',
        'morning', 'midday', 'afternoon', 'golden-hour-evening', 'dusk'
      ]
      for (const phase of phases) {
        expect(PHASE_INFO[phase]).toBeDefined()
        expect(PHASE_INFO[phase].label).toBeTruthy()
        expect(typeof PHASE_INFO[phase].isDay).toBe('boolean')
      }
    })
  })

  describe('getAtmosphereParams', () => {
    it('should return parameters for exact hour match', () => {
      const params = DayNightCycleService.getAtmosphereParams(0)

      // Hour 0 is night
      expect(params.turbidity).toBe(18)
      expect(params.rayleigh).toBe(0.8)
      expect(params.sunIntensity).toBe(0.05)
    })

    it('should return parameters for midday', () => {
      const params = DayNightCycleService.getAtmosphereParams(13)

      // Hour 13 is midday
      expect(params.turbidity).toBe(2)
      expect(params.sunIntensity).toBe(1.50)
      expect(params.sunColor).toBe('#ffffff')
    })

    it('should interpolate between presets', () => {
      // Hour 6.5 should be between blue-hour (6) and golden-hour (7)
      const params = DayNightCycleService.getAtmosphereParams(6.5)

      // turbidity: 12 (blue-hour) to 6 (golden-hour) => ~9
      expect(params.turbidity).toBeGreaterThan(6)
      expect(params.turbidity).toBeLessThan(12)
    })

    it('should handle wrap-around for night', () => {
      // Hour 23 should interpolate between dusk (20) and night (24/0)
      const params = DayNightCycleService.getAtmosphereParams(23)

      // Should have some night characteristics
      expect(params.turbidity).toBeGreaterThan(14) // Between 14 (dusk) and 18 (night)
    })

    it('should handle hours over 24', () => {
      const params1 = DayNightCycleService.getAtmosphereParams(25)
      const params2 = DayNightCycleService.getAtmosphereParams(1)

      expect(params1.turbidity).toBeCloseTo(params2.turbidity, 1)
    })

    it('should handle negative hours', () => {
      const params1 = DayNightCycleService.getAtmosphereParams(-1)
      const params2 = DayNightCycleService.getAtmosphereParams(23)

      expect(params1.turbidity).toBeCloseTo(params2.turbidity, 1)
    })
  })

  describe('getDayPhase', () => {
    it('should return correct phase for exact hours', () => {
      expect(DayNightCycleService.getDayPhase(0)).toBe('night')
      expect(DayNightCycleService.getDayPhase(6)).toBe('blue-hour')
      expect(DayNightCycleService.getDayPhase(7)).toBe('golden-hour')
      expect(DayNightCycleService.getDayPhase(13)).toBe('midday')
      expect(DayNightCycleService.getDayPhase(19)).toBe('golden-hour-evening')
      expect(DayNightCycleService.getDayPhase(20)).toBe('dusk')
    })
  })

  describe('isDay', () => {
    it('should return false for night hours', () => {
      expect(DayNightCycleService.isDay(0)).toBe(false)
      expect(DayNightCycleService.isDay(5)).toBe(false)
      expect(DayNightCycleService.isDay(6)).toBe(false)
    })

    it('should return true for day hours', () => {
      expect(DayNightCycleService.isDay(7)).toBe(true)  // golden-hour
      expect(DayNightCycleService.isDay(9)).toBe(true)  // morning
      expect(DayNightCycleService.isDay(12)).toBe(true) // midday
      expect(DayNightCycleService.isDay(17)).toBe(true) // afternoon
      expect(DayNightCycleService.isDay(19)).toBe(true) // golden-hour-evening
    })

    it('should return false for dusk', () => {
      expect(DayNightCycleService.isDay(20)).toBe(false)
    })
  })

  describe('getWindowLightIntensity', () => {
    it('should be high at night', () => {
      const intensity = DayNightCycleService.getWindowLightIntensity(22)
      // Night: windowEmissiveIntensity=1.2, windowLitFraction=0.7
      // But at hour 22, we're interpolating between dusk (20) and night (24)
      // dusk: windowEmissiveIntensity=0.5, windowLitFraction=0.3
      // night: windowEmissiveIntensity=1.2, windowLitFraction=0.7
      // At hour 22: t=0.5 between dusk and night -> intensity ≈ 0.85 * 0.5 = 0.425
      expect(intensity).toBeGreaterThan(0.3)
    })

    it('should be zero at midday', () => {
      const intensity = DayNightCycleService.getWindowLightIntensity(13)
      expect(intensity).toBe(0)
    })

    it('should be moderate at golden hour', () => {
      const intensity = DayNightCycleService.getWindowLightIntensity(7)
      // golden-hour: windowEmissiveIntensity=0.2, windowLitFraction=0.15
      // result = 0.2 * 0.15 = 0.03
      expect(intensity).toBeCloseTo(0.03, 2)
    })
  })

  describe('color interpolation', () => {
    it('should interpolate between colors', () => {
      // Hour 6.5 interpolates between blue-hour and golden-hour
      // Blue-hour sun: #5566aa, Golden-hour sun: #ff9944
      const params = DayNightCycleService.getAtmosphereParams(6.5)

      // Color should be between #5566aa and #ff9944
      // Not exact match since it's halfway interpolated
      expect(params.sunColor).toMatch(/^#[0-9a-f]{6}$/i)
    })

    it('should produce valid hex colors', () => {
      for (let hour = 0; hour < 24; hour += 0.5) {
        const params = DayNightCycleService.getAtmosphereParams(hour)
        expect(params.sunColor).toMatch(/^#[0-9a-f]{6}$/i)
        expect(params.fogColor).toMatch(/^#[0-9a-f]{6}$/i)
        expect(params.skyColor).toMatch(/^#[0-9a-f]{6}$/i)
      }
    })
  })

  describe('fog parameters', () => {
    it('should have higher fog density at night', () => {
      const nightFog = DayNightCycleService.getAtmosphereParams(0)
      const dayFog = DayNightCycleService.getAtmosphereParams(13)

      expect(nightFog.fogDensity).toBeGreaterThan(dayFog.fogDensity)
    })

    it('should have fixed fogNear and fogFar', () => {
      const params = DayNightCycleService.getAtmosphereParams(12)
      expect(params.fogNear).toBe(50)
      expect(params.fogFar).toBe(800)
    })
  })

  describe('bloom parameters', () => {
    it('should have high bloom at night for windows', () => {
      const night = DayNightCycleService.getAtmosphereParams(0)
      const day = DayNightCycleService.getAtmosphereParams(13)

      expect(night.bloomIntensity).toBeGreaterThan(day.bloomIntensity)
      expect(night.bloomThreshold).toBeGreaterThan(day.bloomThreshold)
    })
  })
})