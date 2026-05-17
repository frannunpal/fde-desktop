/**
 * Render state tests — validates that all flat store fields work correctly.
 *
 * Verifies:
 *  - Flat store fields exist for all render-relevant categories
 *  - Each field has a working setter
 *  - Fields can be independently mutated
 *  - Default values are in expected ranges
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { act } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

describe('citiesStore render fields (flat store)', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().reset();
    });
  });

  // ===========================================================================
  // Lighting
  // ===========================================================================

  describe('lighting fields', () => {
    it('has sunAngle with default 135', () => {
      expect(useCitiesStore.getState().sunAngle).toBe(135); // Southeast mid-morning
    });

    it('has sunElevation with default 35', () => {
      expect(useCitiesStore.getState().sunElevation).toBe(35); // ~35° balanced shadows
    });

    it('has sunColor with default hex', () => {
      expect(useCitiesStore.getState().sunColor).toMatch(/^#[0-9a-f]{6}$/i);
    });

    it('has ambientIntensity with default 0.2', () => {
      expect(useCitiesStore.getState().ambientIntensity).toBe(0.2); // Research: 0.05-0.2
    });

    it('has directionalIntensity with default 1.5', () => {
      expect(useCitiesStore.getState().directionalIntensity).toBe(1.5); // Research: 0.5-2.0
    });
  });

  // ===========================================================================
  // Fog
  // ===========================================================================

  describe('fog fields', () => {
    it('has fogDensity', () => {
      expect(typeof useCitiesStore.getState().fogDensity).toBe('number');
    });

    it('has fogNear', () => {
      expect(typeof useCitiesStore.getState().fogNear).toBe('number');
    });

    it('has fogFar', () => {
      expect(typeof useCitiesStore.getState().fogFar).toBe('number');
    });

    it('has fogColor as hex string', () => {
      expect(useCitiesStore.getState().fogColor).toMatch(/^#/);
    });
  });

  // ===========================================================================
  // Post-processing
  // ===========================================================================

  describe('post-processing fields', () => {
    it('has vignetteIntensity', () => {
      expect(typeof useCitiesStore.getState().vignetteIntensity).toBe('number');
    });

    it('has vignetteOffset', () => {
      expect(typeof useCitiesStore.getState().vignetteOffset).toBe('number');
    });

    it('has toneMappingExposure', () => {
      expect(typeof useCitiesStore.getState().toneMappingExposure).toBe('number');
    });
  });

  // ===========================================================================
  // Camera
  // ===========================================================================

  describe('camera fields', () => {
    it('has camLat, camLon as numbers', () => {
      const s = useCitiesStore.getState();
      expect(typeof s.camLat).toBe('number');
      expect(typeof s.camLon).toBe('number');
    });

    it('has camZoom, camPitch, camBearing as numbers', () => {
      const s = useCitiesStore.getState();
      expect(typeof s.camZoom).toBe('number');
      expect(typeof s.camPitch).toBe('number');
      expect(typeof s.camBearing).toBe('number');
    });
  });

  // ===========================================================================
  // Time of day
  // ===========================================================================

  describe('time of day', () => {
    it('has timeOfDay as number (default 9.5)', () => {
      const s = useCitiesStore.getState();
      expect(typeof s.timeOfDay).toBe('number');
      expect(s.timeOfDay).toBe(9.5);
    });

    it('has useRealTime boolean', () => {
      expect(typeof useCitiesStore.getState().useRealTime).toBe('boolean');
    });
  });

  // ===========================================================================
  // Setter tests
  // ===========================================================================

  describe('individual setters modify state', () => {
    it('setFogDensity updates fogDensity', () => {
      act(() => useCitiesStore.getState().setFogDensity(0.001));
      expect(useCitiesStore.getState().fogDensity).toBe(0.001);
    });

    it('setVignetteIntensity updates vignetteIntensity', () => {
      act(() => useCitiesStore.getState().setVignetteIntensity(0.5));
      expect(useCitiesStore.getState().vignetteIntensity).toBe(0.5);
    });

    it('setToneMappingExposure updates toneMappingExposure', () => {
      act(() => useCitiesStore.getState().setToneMappingExposure(2.0));
      expect(useCitiesStore.getState().toneMappingExposure).toBe(2.0);
    });

    it('setFogColor updates fogColor', () => {
      act(() => useCitiesStore.getState().setFogColor('#ff0000'));
      expect(useCitiesStore.getState().fogColor).toBe('#ff0000');
    });
  });

  // ===========================================================================
  // Independence
  // ===========================================================================

  describe('setters are independent', () => {
    it('changing fog does not affect other lighting', () => {
      const originalSunAngle = useCitiesStore.getState().sunAngle;

      act(() => useCitiesStore.getState().setFogDensity(0.999));

      expect(useCitiesStore.getState().fogDensity).toBe(0.999);
      expect(useCitiesStore.getState().sunAngle).toBe(originalSunAngle);
    });

    it('changing camera does not affect lighting', () => {
      const originalSunAngle = useCitiesStore.getState().sunAngle;

      act(() => useCitiesStore.getState().setCamLat(50));

      expect(useCitiesStore.getState().sunAngle).toBe(originalSunAngle);
    });
  });
});
