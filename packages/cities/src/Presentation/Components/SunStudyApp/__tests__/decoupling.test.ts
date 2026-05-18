/**
 * Decoupling tests — verify SunStudyApp is fully independent from CitiesApp
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  useSunStudyStore,
  DEFAULT_SUN_STUDY_STATE,
} from '../../../../Infrastructure/Stores/sunStudyStore';

describe('Decoupling — Store independence', () => {
  beforeEach(() => {
    useSunStudyStore.setState(DEFAULT_SUN_STUDY_STATE);
  });

  it('should not share state with citiesStore', () => {
    const state = useSunStudyStore.getState();
    expect(state.camLat).toBe(39.456);
    expect(state.camLon).toBe(-0.352);
    expect(state.camLat).not.toBe(39.17);
    expect(state.camLon).not.toBe(-3.02);
  });

  it('should have its own timeOfDay default (noon = 180)', () => {
    expect(useSunStudyStore.getState().timeOfDay).toBe(180);
  });

  it('should allow full state cycle without external interference', () => {
    useSunStudyStore.getState().setSunAngle(90);
    useSunStudyStore.getState().setShadowsEnabled(false);
    useSunStudyStore.getState().setTimeOfDay(6);
    useSunStudyStore.getState().setCamZoom(10);
    useSunStudyStore.getState().setAmbientIntensity(0.1);

    expect(useSunStudyStore.getState().sunAngle).toBe(90);
    expect(useSunStudyStore.getState().shadowsEnabled).toBe(false);
    expect(useSunStudyStore.getState().timeOfDay).toBe(6);
    expect(useSunStudyStore.getState().camZoom).toBe(10);
    expect(useSunStudyStore.getState().ambientIntensity).toBe(0.1);

    useSunStudyStore.setState(DEFAULT_SUN_STUDY_STATE);

    const state = useSunStudyStore.getState();
    expect(state.shadowsEnabled).toBe(true);
    expect(state.timeOfDay).toBe(180);
    expect(state.camZoom).toBe(16);
    expect(state.sunAngle).toBe(0);
    expect(state.sunElevation).toBe(45);
    expect(state.ambientIntensity).toBe(0.5);
    expect(state.directionalIntensity).toBe(0.8);
    expect(state.useRealTime).toBe(false);
    expect(state.timeSpeed).toBe(1);
    expect(state.simulationDate).toBeNull();
  });

  it('should handle flyTo target independently', () => {
    const target = { longitude: -0.5, latitude: 39.5, zoom: 14, pitch: 30, bearing: 45 };
    useSunStudyStore.getState().setFlyToTarget(target);
    expect(useSunStudyStore.getState().flyToTarget).toEqual(target);
    useSunStudyStore.getState().setFlyToTarget(null);
    expect(useSunStudyStore.getState().flyToTarget).toBeNull();
  });

  it('should handle simulationDate independently', () => {
    expect(useSunStudyStore.getState().simulationDate).toBeNull();
    useSunStudyStore.getState().setSimulationDate('2026-06-21T12:00:00Z');
    expect(useSunStudyStore.getState().simulationDate).toBe('2026-06-21T12:00:00Z');
    useSunStudyStore.getState().setSimulationDate(null);
    expect(useSunStudyStore.getState().simulationDate).toBeNull();
  });

  it('should toggle shadows independently', () => {
    expect(useSunStudyStore.getState().shadowsEnabled).toBe(true);
    useSunStudyStore.getState().setShadowsEnabled(false);
    expect(useSunStudyStore.getState().shadowsEnabled).toBe(false);
    useSunStudyStore.getState().setShadowsEnabled(true);
    expect(useSunStudyStore.getState().shadowsEnabled).toBe(true);
  });

  it('should manage all camera position fields independently', () => {
    useSunStudyStore.getState().setCamLat(40.0);
    useSunStudyStore.getState().setCamLon(-3.5);
    useSunStudyStore.getState().setCamZoom(12);
    useSunStudyStore.getState().setCamPitch(60);
    useSunStudyStore.getState().setCamBearing(90);
    const s = useSunStudyStore.getState();
    expect(s.camLat).toBe(40.0);
    expect(s.camLon).toBe(-3.5);
    expect(s.camZoom).toBe(12);
    expect(s.camPitch).toBe(60);
    expect(s.camBearing).toBe(90);
  });
});

describe('Decoupling — Static verification', () => {
  it('DEFAULT_SUN_STUDY_STATE should have correct defaults', () => {
    expect(DEFAULT_SUN_STUDY_STATE.sunAngle).toBe(0);
    expect(DEFAULT_SUN_STUDY_STATE.sunElevation).toBe(45);
    expect(DEFAULT_SUN_STUDY_STATE.camLat).toBe(39.456);
    expect(DEFAULT_SUN_STUDY_STATE.camLon).toBe(-0.352);
    expect(DEFAULT_SUN_STUDY_STATE.camLat).not.toBe(39.17);
  });

  it('SunStudyApp entry should export required symbols', async () => {
    const mod = await import('../index');
    expect(mod.SunStudyApp).toBeDefined();
    expect(typeof mod.SunStudyApp).toBe('function');
    expect(mod.sunStudyAppEntry).toBeDefined();
    expect(mod.sunStudyAppEntry.id).toBe('sun-study');
    expect(mod.SUN_STUDY_APP_ID).toBe('sun-study');
  });

  it('store should have all required action methods', () => {
    const store = useSunStudyStore.getState();
    expect(typeof store.setSunAngle).toBe('function');
    expect(typeof store.setSunElevation).toBe('function');
    expect(typeof store.setShadowsEnabled).toBe('function');
    expect(typeof store.setTimeOfDay).toBe('function');
    expect(typeof store.setCamLat).toBe('function');
    expect(typeof store.setCamLon).toBe('function');
    expect(typeof store.setCamZoom).toBe('function');
  });
});
