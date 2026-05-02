/**
 * useDayNightCycle Tests
 *
 * Tests for the day/night cycle hook.
 */

import { describe, it, expect, beforeEach } from 'bun:test'
import { getDayPhaseFromTime, isNightTime, isSunBelowHorizon } from './useDayNightCycle'

describe('useDayNightCycle', () => {
  describe('getDayPhaseFromTime', () => {
    it('should return night for 0 (midnight)', () => {
      expect(getDayPhaseFromTime(0)).toBe('night')
    })

    it('should return golden-hour for 7 (sunrise)', () => {
      expect(getDayPhaseFromTime(7)).toBe('golden-hour')
    })

    it('should return morning for 12 (noon) - between morning (9) and midday (13)', () => {
      // At 12:00, we're between morning (9h) and midday (13h), so phase is morning
      expect(getDayPhaseFromTime(12)).toBe('morning')
    })

    it('should return midday for 13 (after noon)', () => {
      // At 13:00, we're at midday preset start
      expect(getDayPhaseFromTime(13)).toBe('midday')
    })

    it('should return dusk for 20', () => {
      expect(getDayPhaseFromTime(20)).toBe('dusk')
    })

    it('should return dusk for 23 (before midnight wrap)', () => {
      // At 23:00, we're between dusk (20h) and night (0h), so phase is dusk
      expect(getDayPhaseFromTime(23)).toBe('dusk')
    })

    it('should return blue-hour for 6', () => {
      expect(getDayPhaseFromTime(6)).toBe('blue-hour')
    })

    it('should return golden-hour-evening for 19', () => {
      expect(getDayPhaseFromTime(19)).toBe('golden-hour-evening')
    })
  })

  describe('isNightTime', () => {
    it('should return true at midnight', () => {
      expect(isNightTime(0)).toBe(true)
    })

    it('should return true at dawn', () => {
      expect(isNightTime(5)).toBe(true)
    })

    it('should return false at noon', () => {
      expect(isNightTime(12)).toBe(false)
    })

    it('should return true at dusk', () => {
      expect(isNightTime(20)).toBe(true)
    })

    it('should return true late night', () => {
      expect(isNightTime(22)).toBe(true)
    })

    it('should return false during day', () => {
      expect(isNightTime(10)).toBe(false)
      expect(isNightTime(15)).toBe(false)
    })
  })

  describe('isSunBelowHorizon', () => {
    it('should return true before 6am', () => {
      expect(isSunBelowHorizon(0)).toBe(true)
      expect(isSunBelowHorizon(3)).toBe(true)
      expect(isSunBelowHorizon(5.99)).toBe(true)
    })

    it('should return false during day', () => {
      expect(isSunBelowHorizon(6)).toBe(false)
      expect(isSunBelowHorizon(12)).toBe(false)
      expect(isSunBelowHorizon(18)).toBe(false)
    })

    it('should return true at 20 and after (after sunset)', () => {
      // At 20:00, we're in dusk phase (sun just below horizon)
      expect(isSunBelowHorizon(20)).toBe(true)
      expect(isSunBelowHorizon(21)).toBe(true)
      expect(isSunBelowHorizon(23)).toBe(true)
      expect(isSunBelowHorizon(24)).toBe(true)
    })
  })
})