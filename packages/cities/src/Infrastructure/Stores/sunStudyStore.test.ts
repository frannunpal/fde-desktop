import { describe, it, expect, beforeEach } from 'vitest';
import { useSunStudyStore, DEFAULT_SUN_STUDY_STATE } from './sunStudyStore';

describe('sunStudyStore', () => {
  beforeEach(() => {
    useSunStudyStore.setState(DEFAULT_SUN_STUDY_STATE);
  });

  it('should initialize with default values', () => {
    const state = useSunStudyStore.getState();
    expect(state.sunAngle).toBe(0);
    expect(state.sunElevation).toBe(45);
    expect(state.ambientIntensity).toBe(0.5);
    expect(state.directionalIntensity).toBe(0.8);
    expect(state.shadowsEnabled).toBe(true);
    expect(state.timeOfDay).toBe(180);
    expect(state.timeSpeed).toBe(1);
    expect(state.useRealTime).toBe(false);
    expect(state.simulationDate).toBeNull();
    expect(state.camLat).toBe(39.456);
    expect(state.camLon).toBe(-0.352);
    expect(state.camZoom).toBe(16);
    expect(state.camPitch).toBe(45);
    expect(state.camBearing).toBe(0);
    expect(state.flyToTarget).toBeNull();
  });

  it('should update sunAngle', () => {
    useSunStudyStore.getState().setSunAngle(90);
    expect(useSunStudyStore.getState().sunAngle).toBe(90);
  });

  it('should update sunElevation', () => {
    useSunStudyStore.getState().setSunElevation(30);
    expect(useSunStudyStore.getState().sunElevation).toBe(30);
  });

  it('should update ambientIntensity', () => {
    useSunStudyStore.getState().setAmbientIntensity(0.2);
    expect(useSunStudyStore.getState().ambientIntensity).toBe(0.2);
  });

  it('should update directionalIntensity', () => {
    useSunStudyStore.getState().setDirectionalIntensity(1.0);
    expect(useSunStudyStore.getState().directionalIntensity).toBe(1.0);
  });

  it('should toggle shadowsEnabled', () => {
    useSunStudyStore.getState().setShadowsEnabled(false);
    expect(useSunStudyStore.getState().shadowsEnabled).toBe(false);
  });

  it('should update timeOfDay', () => {
    useSunStudyStore.getState().setTimeOfDay(0);
    expect(useSunStudyStore.getState().timeOfDay).toBe(0);
  });

  it('should update timeSpeed', () => {
    useSunStudyStore.getState().setTimeSpeed(10);
    expect(useSunStudyStore.getState().timeSpeed).toBe(10);
  });

  it('should update useRealTime', () => {
    useSunStudyStore.getState().setUseRealTime(true);
    expect(useSunStudyStore.getState().useRealTime).toBe(true);
  });

  it('should update simulationDate', () => {
    useSunStudyStore.getState().setSimulationDate('2026-06-21T12:00:00Z');
    expect(useSunStudyStore.getState().simulationDate).toBe('2026-06-21T12:00:00Z');
  });

  it('should update camera position', () => {
    useSunStudyStore.getState().setCamLat(40.0);
    useSunStudyStore.getState().setCamLon(-3.0);
    useSunStudyStore.getState().setCamZoom(10);
    useSunStudyStore.getState().setCamPitch(60);
    useSunStudyStore.getState().setCamBearing(90);
    expect(useSunStudyStore.getState().camLat).toBe(40.0);
    expect(useSunStudyStore.getState().camLon).toBe(-3.0);
    expect(useSunStudyStore.getState().camZoom).toBe(10);
    expect(useSunStudyStore.getState().camPitch).toBe(60);
    expect(useSunStudyStore.getState().camBearing).toBe(90);
  });

  it('should update flyToTarget', () => {
    const target = {
      longitude: -0.5,
      latitude: 39.5,
      zoom: 14,
      pitch: 30,
      bearing: 45,
    };
    useSunStudyStore.getState().setFlyToTarget(target);
    expect(useSunStudyStore.getState().flyToTarget).toEqual(target);

    useSunStudyStore.getState().setFlyToTarget(null);
    expect(useSunStudyStore.getState().flyToTarget).toBeNull();
  });

  it('should reset to defaults via setState', () => {
    useSunStudyStore.getState().setSunAngle(180);
    useSunStudyStore.getState().setShadowsEnabled(false);
    useSunStudyStore.setState(DEFAULT_SUN_STUDY_STATE);
    expect(useSunStudyStore.getState().sunAngle).toBe(0);
    expect(useSunStudyStore.getState().shadowsEnabled).toBe(true);
  });
});
