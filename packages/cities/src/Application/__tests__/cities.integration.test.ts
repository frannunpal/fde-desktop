/**
 * Cities 3D Integration Tests (Vitest)
 *
 * Integration tests linking multiple components together.
 * Verifies Theatre editor + scene inspector + store coordination.
 *
 * Run with: cd packages/cities && bun test
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { act } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useSceneDebugStore } from '../../Presentation/Components/MapCanvas3D/SceneDebugger/sceneDebugStore';
import {
  getDefaultValues,
  valuesAreEqual,
  buildTheatreValues,
  THEATRE_PROPERTY_KEYS,
  THEATRE_PROPERTIES,
} from '../../Presentation/Components/MapCanvas3D/theatreSchema';
import { DayNightCycleService, ATMOSPHERE_PRESETS } from '../Services/DayNightCycleService';
import type { DayPhase } from '../../Shared/Types/scene3d';

// -----------------------------------------------------------------------
// NOTE: citiesStore has TWO parallel namespaces for render params:
//   - Top-level: sunAngle, sunElevation, showBoundingBox, showWireframe,
//     turbidity, rayleigh, etc. (THEATRE_PROPERTY_KEYS live here)
//   - render: RenderState — computed fields like sunPosition, phase, isNight
//
// We test both namespaces separately.
// -----------------------------------------------------------------------

describe('Cities 3D Integration', () => {
  describe('Store ↔ Theatre schema consistency', () => {
    beforeEach(() => {
      act(() => {
        useCitiesStore.getState().reset();
      });
    });

    it('every THEATRE_PROPERTY_KEY is a top-level CitiesState property', () => {
      const store = useCitiesStore.getState();
      for (const key of THEATRE_PROPERTY_KEYS) {
        expect(store).toHaveProperty(key as keyof typeof store);
      }
    });

    it('THEATRE_PROPERTY_KEYS includes debug booleans', () => {
      const store = useCitiesStore.getState();
      expect(store).toHaveProperty('showBoundingBox');
      expect(store).toHaveProperty('showWireframe');
    });

    it('updateRender preserves top-level lighting properties', () => {
      const initial = {
        sunAngle: useCitiesStore.getState().sunAngle,
        sunElevation: useCitiesStore.getState().sunElevation,
        turbidity: useCitiesStore.getState().turbidity,
      };

      act(() => {
        useCitiesStore.getState().updateRender({ timeOfDay: 14, phase: 'afternoon' });
      });

      // updateRender only touches render; top-level unchanged
      expect(useCitiesStore.getState().sunAngle).toBe(initial.sunAngle);
      expect(useCitiesStore.getState().sunElevation).toBe(initial.sunElevation);
      expect(useCitiesStore.getState().turbidity).toBe(initial.turbidity);
    });

    it('reset() restores all THEATRE_PROPERTY_KEYS to default values', () => {
      // Change some top-level lighting props
      act(() => {
        useCitiesStore.getState().setSunAngle(90);
        useCitiesStore.getState().setShowBoundingBox(false);
        useCitiesStore.getState().setTurbidity(10);
      });

      const defaults = getDefaultValues();

      // Verify changed
      expect(useCitiesStore.getState().sunAngle).toBe(90);
      expect(useCitiesStore.getState().showBoundingBox).toBe(false);
      expect(useCitiesStore.getState().turbidity).toBe(10);

      // Reset
      act(() => {
        useCitiesStore.getState().reset();
      });

      // Should be back to defaults
      expect(useCitiesStore.getState().sunAngle).toBe(defaults.sunAngle);
      expect(useCitiesStore.getState().showBoundingBox).toBe(defaults.showBoundingBox);
      expect(useCitiesStore.getState().turbidity).toBe(defaults.turbidity);
    });

    it('buildTheatreValues produces values for all THEATRE_PROPERTY_KEYS', () => {
      const store = useCitiesStore.getState();
      const values = buildTheatreValues(store as any);

      for (const key of THEATRE_PROPERTY_KEYS) {
        expect(values).toHaveProperty(key);
      }
    });
  });

  describe('render: RenderState consistency', () => {
    beforeEach(() => {
      act(() => {
        useCitiesStore.getState().reset();
      });
    });

    it('store.render.timeOfDay and store.render.phase exist', () => {
      const { render } = useCitiesStore.getState();
      expect(typeof render.timeOfDay).toBe('number');
      expect(typeof render.phase).toBe('string');
    });

    it('updateRender modifies store.render fields', () => {
      act(() => {
        useCitiesStore.getState().updateRender({ timeOfDay: 20, phase: 'night' });
      });
      expect(useCitiesStore.getState().render.timeOfDay).toBe(20);
      expect(useCitiesStore.getState().render.phase).toBe('night');
    });

    it('updateRender preserves other render fields', () => {
      const initial = { ...useCitiesStore.getState().render };

      act(() => {
        useCitiesStore.getState().updateRender({ timeOfDay: 14 });
      });

      const updated = useCitiesStore.getState().render;
      expect(updated.phase).toBe(initial.phase);
      expect(updated.sunPosition).toEqual(initial.sunPosition);
    });

    it('store.render contains post-processing fields', () => {
      const { render } = useCitiesStore.getState();
      expect(typeof render.bloomIntensity).toBe('number');
      expect(typeof render.toneMappingExposure).toBe('number');
      expect(typeof render.vignetteIntensity).toBe('number');
    });
  });

  describe('DayNightCycleService ↔ citiesStore', () => {
    beforeEach(() => {
      act(() => {
        useCitiesStore.getState().reset();
      });
    });

    it('DayNightCycleService.getPhase returns a valid DayPhase for all hours', () => {
      const phases = new Set<DayPhase>();
      for (let hour = 0; hour < 24; hour++) {
        phases.add(DayNightCycleService.getPhase(hour));
      }
      // Should cover multiple phases
      expect(phases.size).toBeGreaterThanOrEqual(3);
    });

    it('DayNightCycleService.isSunBelowHorizon is true at night hours', () => {
      expect(DayNightCycleService.isSunBelowHorizon(2)).toBe(true);
      expect(DayNightCycleService.isSunBelowHorizon(12)).toBe(false);
    });

    it('DayNightCycleService.isNightTime is true at extreme hours', () => {
      expect(DayNightCycleService.isNightTime(3)).toBe(true);
      expect(DayNightCycleService.isNightTime(14)).toBe(false);
    });

    it('ATMOSPHERE_PRESETS has 9 entries (one per phase)', () => {
      expect(ATMOSPHERE_PRESETS.length).toBe(9);
    });

    it('each ATMOSPHERE_PRESETS entry has required fields', () => {
      for (const preset of ATMOSPHERE_PRESETS) {
        expect(preset.hour).toBeDefined();
        expect(typeof preset.hour).toBe('number');
        expect(preset.phase).toBeDefined();
        expect(typeof preset.phase).toBe('string');
        expect(preset.turbidity).toBeDefined();
        expect(preset.rayleigh).toBeDefined();
        expect(preset.sunColor).toBeDefined();
        expect(preset.sunIntensity).toBeDefined();
        expect(preset.hemisphereIntensity).toBeDefined();
        expect(preset.bloomIntensity).toBeDefined();
        expect(preset.windowEmissiveColor).toBeDefined();
        expect(preset.windowEmissiveIntensity).toBeDefined();
        expect(preset.windowLitFraction).toBeDefined();
      }
    });

    it('ATMOSPHERE_PRESETS covers all 9 phases', () => {
      const phases = new Set(ATMOSPHERE_PRESETS.map(p => p.phase));
      expect(phases.size).toBe(9);
    });

    it('reset() restores default timeOfDay (12 = midday)', () => {
      act(() => {
        useCitiesStore.getState().updateRender({ timeOfDay: 22 });
      });
      expect(useCitiesStore.getState().render.timeOfDay).toBe(22);

      act(() => {
        useCitiesStore.getState().reset();
      });
      expect(useCitiesStore.getState().render.timeOfDay).toBe(12);
    });
  });

  describe('sceneDebugStore ↔ citiesStore', () => {
    beforeEach(() => {
      act(() => {
        useSceneDebugStore.getState().reset();
        useCitiesStore.getState().reset();
      });
    });

    it('sceneDebugStore.reset() clears selection without affecting citiesStore', () => {
      act(() => {
        useCitiesStore.getState().setSunAngle(99);
      });

      act(() => {
        useSceneDebugStore.getState().selectObject('some-id');
      });
      expect(useSceneDebugStore.getState().selectedObjectId).toBe('some-id');

      act(() => {
        useSceneDebugStore.getState().reset();
      });
      expect(useSceneDebugStore.getState().selectedObjectId).toBeNull();
      // citiesStore unchanged
      expect(useCitiesStore.getState().sunAngle).toBe(99);
    });

    it('setSceneTree with empty tree clears rootNodeIds', () => {
      act(() => {
        useSceneDebugStore.getState().setSceneTree([], []);
      });
      expect(useSceneDebugStore.getState().rootNodeIds).toEqual([]);
    });

    it('selectObject allows null to clear selection', () => {
      act(() => {
        useSceneDebugStore.getState().selectObject('node-1');
      });
      expect(useSceneDebugStore.getState().selectedObjectId).toBe('node-1');

      act(() => {
        useSceneDebugStore.getState().selectObject(null);
      });
      expect(useSceneDebugStore.getState().selectedObjectId).toBeNull();
    });
  });
});
