import { describe, it, expect } from 'vitest'
import { getDayPhaseFromTime, isNightTime, isSunBelowHorizon } from './useDayNightCycle'

describe('useDayNightCycle helpers', () => {
  describe('getDayPhaseFromTime', () => {
    it('returns midday at 12', () => {
      expect(getDayPhaseFromTime(12)).toBe('midday')
    })

    it('returns night at 0', () => {
      expect(getDayPhaseFromTime(0)).toBe('night')
    })

    it('returns golden-hour at 7.4', () => {
      expect(getDayPhaseFromTime(7.4)).toBe('golden-hour')
    })
  })

  describe('isNightTime', () => {
    it('returns true at 2am', () => {
      expect(isNightTime(2)).toBe(true)
    })

    it('returns false at noon', () => {
      expect(isNightTime(12)).toBe(false)
    })

    it('returns true at 22', () => {
      expect(isNightTime(22)).toBe(true)
    })
  })

  describe('isSunBelowHorizon', () => {
    it('returns true at midnight', () => {
      expect(isSunBelowHorizon(0)).toBe(true)
    })

    it('returns false at midday', () => {
      expect(isSunBelowHorizon(12)).toBe(false)
    })

    it('returns true at 21:00', () => {
      expect(isSunBelowHorizon(21)).toBe(true)
    })
  })
})

// Note: The hook itself (useDayNightCycle) requires React context and is
// tested via integration/browser tests. The pure helpers above cover the
// business logic that DayNightCycleService also tests at the Application layer.
