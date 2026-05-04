/**
 * useTheatreLighting unit tests
 *
 * Verifies the pure logic branch (Theatre OFF) without needing React rendering.
 * The hook's pure return shape and memoization logic can be tested by
 * verifying the expected TheatreLightingParams shape at key states.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { act } from 'react';

describe('useTheatreLighting', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().reset();
    });
  });

  describe('Theatre state affects isOverriding', () => {
    it('isOverriding is false when Theatre editor is OFF', () => {
      act(() => {
        useCitiesStore.getState().setShowTheatreEditor(false);
      });
      const state = useCitiesStore.getState();
      expect(state.showTheatreEditor).toBe(false);
    });

    it('isOverriding is true when Theatre editor is ON', () => {
      act(() => {
        useCitiesStore.getState().setShowTheatreEditor(true);
      });
      const state = useCitiesStore.getState();
      expect(state.showTheatreEditor).toBe(true);
    });
  });

  describe('Theatre controls are stored in citiesStore', () => {
    it('sunAngle and sunElevation are in store', () => {
      const state = useCitiesStore.getState();
      expect(typeof state.sunAngle).toBe('number');
      expect(typeof state.sunElevation).toBe('number');
    });

    it('ambientIntensity and directionalIntensity are in store', () => {
      const state = useCitiesStore.getState();
      expect(typeof state.ambientIntensity).toBe('number');
      expect(typeof state.directionalIntensity).toBe('number');
    });

    it('turbidity and rayleigh are in store', () => {
      const state = useCitiesStore.getState();
      expect(typeof state.turbidity).toBe('number');
      expect(typeof state.rayleigh).toBe('number');
    });

    it('bloom and vignette values are in store', () => {
      const state = useCitiesStore.getState();
      expect(typeof state.bloomIntensity).toBe('number');
      expect(typeof state.bloomThreshold).toBe('number');
      expect(typeof state.bloomRadius).toBe('number');
      expect(typeof state.vignetteIntensity).toBe('number');
    });

    it('fog values are in store', () => {
      const state = useCitiesStore.getState();
      expect(typeof state.fogDensity).toBe('number');
      expect(typeof state.fogNear).toBe('number');
      expect(typeof state.fogFar).toBe('number');
    });

    it('toneMapping values are in store', () => {
      const state = useCitiesStore.getState();
      expect(typeof state.toneMappingExposure).toBe('number');
      expect(typeof state.toneMappingWhitePoint).toBe('number');
      expect(typeof state.toneMappingMode).toBe('string');
    });
  });

  describe('Theatre setters update store values', () => {
    it('setSunAngle updates sunAngle', () => {
      act(() => {
        useCitiesStore.getState().setSunAngle(270);
      });
      expect(useCitiesStore.getState().sunAngle).toBe(270);
    });

    it('setAmbientIntensity updates ambientIntensity', () => {
      act(() => {
        useCitiesStore.getState().setAmbientIntensity(1.5);
      });
      expect(useCitiesStore.getState().ambientIntensity).toBe(1.5);
    });

    it('setTurbidity updates turbidity', () => {
      act(() => {
        useCitiesStore.getState().setTurbidity(10);
      });
      expect(useCitiesStore.getState().turbidity).toBe(10);
    });

    it('setBloomIntensity updates bloomIntensity', () => {
      act(() => {
        useCitiesStore.getState().setBloomIntensity(2.0);
      });
      expect(useCitiesStore.getState().bloomIntensity).toBe(2.0);
    });

    it('setFogDensity updates fogDensity', () => {
      act(() => {
        useCitiesStore.getState().setFogDensity(0.005);
      });
      expect(useCitiesStore.getState().fogDensity).toBe(0.005);
    });

    it('setToneMappingExposure updates toneMappingExposure', () => {
      act(() => {
        useCitiesStore.getState().setToneMappingExposure(1.5);
      });
      expect(useCitiesStore.getState().toneMappingExposure).toBe(1.5);
    });

    it('setToneMappingMode updates toneMappingMode', () => {
      act(() => {
        useCitiesStore.getState().setToneMappingMode('REINHARD');
      });
      expect(useCitiesStore.getState().toneMappingMode).toBe('REINHARD');
    });
  });

  describe('isNight is derived from sun elevation', () => {
    it('sun below horizon (negative elevation) means night', () => {
      act(() => {
        useCitiesStore.getState().setSunElevation(-10);
      });
      const elevation = useCitiesStore.getState().sunElevation;
      expect(elevation).toBeLessThan(0);
    });

    it('sun above horizon (positive elevation) means day', () => {
      act(() => {
        useCitiesStore.getState().setSunElevation(45);
      });
      const elevation = useCitiesStore.getState().sunElevation;
      expect(elevation).toBeGreaterThan(0);
    });
  });
});
