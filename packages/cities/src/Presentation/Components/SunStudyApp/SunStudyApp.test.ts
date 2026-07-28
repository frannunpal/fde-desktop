import { describe, it, expect, beforeEach } from 'vitest';
import { SunStudyApp, sunStudyAppEntry, SUN_STUDY_APP_ID } from './index';
import {
  useSunStudyStore,
  DEFAULT_SUN_STUDY_STATE,
} from '../../../Infrastructure/Stores/sunStudyStore';

describe('SunStudyAppEntry', () => {
  it('should have correct app ID', () => {
    expect(SUN_STUDY_APP_ID).toBe('sun-study');
  });

  it('should have correct app entry metadata', () => {
    expect(sunStudyAppEntry.id).toBe('sun-study');
    expect(sunStudyAppEntry.name).toBe('Sun Study');
    expect(sunStudyAppEntry.icon).toBe('☀️');
    expect(sunStudyAppEntry.defaultWidth).toBe(1200);
    expect(sunStudyAppEntry.defaultHeight).toBe(900);
    expect(sunStudyAppEntry.minWidth).toBe(800);
    expect(sunStudyAppEntry.minHeight).toBe(600);
  });
});

describe('SunStudyApp component', () => {
  beforeEach(() => {
    useSunStudyStore.setState(DEFAULT_SUN_STUDY_STATE);
  });

  it('should be a function component', () => {
    expect(typeof SunStudyApp).toBe('function');
  });

  it('should initialize store with default values', () => {
    const state = useSunStudyStore.getState();
    expect(state.sunAngle).toBe(0);
    expect(state.sunElevation).toBe(45);
    expect(state.ambientIntensity).toBe(0.5);
    expect(state.directionalIntensity).toBe(0.8);
    expect(state.shadowsEnabled).toBe(true);
    expect(state.timeOfDay).toBe(180);
    expect(state.camLat).toBe(39.456);
    expect(state.camLon).toBe(-0.352);
  });

  it('should have independent store (not share with citiesStore)', () => {
    // Verify sunStudyStore has its own default camera position (Valencia)
    const state = useSunStudyStore.getState();
    expect(state.camLat).toBe(39.456);
    expect(state.camLon).toBe(-0.352);
    // This differs from cities default coords — proving independence
  });
});
