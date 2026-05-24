/**
 * Verify the store exposes ALL expected actions after factory refactor
 */
import { describe, it, expect } from 'vitest';
import { useCitiesStore } from './citiesStore';
import { useSunStudyStore } from './sunStudyStore';

describe('citiesStore actions completeness', () => {
  it('has all factory-generated numeric setters', () => {
    const actions = useCitiesStore.getState();
    const numericKeys = [
      'sunAngle',
      'sunElevation',
      'ambientIntensity',
      'directionalIntensity',
      'baseAmbientIntensity',
      'timeOfDay',
      'timeSpeed',
      'camLat',
      'camLon',
      'camZoom',
      'camPitch',
      'camBearing',
      'fogDensity',
      'fogNear',
      'fogFar',
      'vignetteIntensity',
      'vignetteOffset',
      'toneMappingExposure',
      'toneMappingContrast',
      'toneMappingSaturation',
      'terrainExaggeration',
      'roadWidthMain',
      'roadWidthMajor',
      'roadWidthMinor',
      'riverOpacity',
      'parksOpacity',
      'roadsOpacity',
      'seaOpacity',
      'buildingsOpacity',
    ];
    for (const key of numericKeys) {
      const setterName = `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;
      const desc = Object.getOwnPropertyDescriptor(actions, setterName);
      expect(desc).toBeDefined();
      expect(typeof desc!.value).toBe('function');
    }
  });

  it('has all factory-generated boolean setters', () => {
    const actions = useCitiesStore.getState();
    const boolKeys = [
      'useRealTime',
      'terrainEnabled',
      'buildingsEnabled',
      'roadsEnabled',
      'parksEnabled',
      'riverEnabled',
      'seaEnabled',
    ];
    for (const key of boolKeys) {
      const setterName = `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;
      const desc = Object.getOwnPropertyDescriptor(actions, setterName);
      expect(desc).toBeDefined();
      expect(typeof desc!.value).toBe('function');
    }
  });

  it('has all factory-generated string setters', () => {
    const actions = useCitiesStore.getState();
    const strKeys = ['sunColor', 'fogColor', 'wireframeColor'];
    for (const key of strKeys) {
      const setterName = `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;
      const desc = Object.getOwnPropertyDescriptor(actions, setterName);
      expect(desc).toBeDefined();
      expect(typeof desc!.value).toBe('function');
    }
  });

  it('has all explicit setters', () => {
    const actions = useCitiesStore.getState();
    const explicitSetters = [
      'setSeed',
      'setViewMode',
      'setColorSchemeId',
      'setUseRandomSeed',
      'setRoadsConfig',
      'setCoastlineConfig',
      'setRiverConfig',
      'setParksConfig',
      'setBuildingsConfig',
      'resetGenerationParams',
      'setGenerationStatus',
      'setGenerationPhase',
      'setGenerationError',
      'setGenerationDone',
      'setTensorField',
      'resetGeneration',
      'selectBuilding',
      'hoverBuilding',
      'highlightNeighborhood',
      'setGeoCoordinates',
      'resetGeoCoordinates',
      'setMapStyle',
      'setSimulationDate',
      'setFlyToTarget',
      'addSceneNode',
      'removeSceneNode',
      'updateNodeProperty',
      'toggleNode',
      'moveNode',
      'createDefaultScene',
      'resetNodeValues',
      'setBuildingFilter',
      'resetBuildingFilters',
      'reset',
      'loadFromCache',
    ];
    for (const name of explicitSetters) {
      const desc = Object.getOwnPropertyDescriptor(actions, name);
      expect(desc).toBeDefined();
      expect(typeof desc!.value).toBe('function');
    }
  });

  it('factories actually update state when called', () => {
    const store = useCitiesStore.getState();
    store.setTimeOfDay(15.5);
    expect(useCitiesStore.getState().timeOfDay).toBe(15.5);
    store.setSunElevation(30);
    expect(useCitiesStore.getState().sunElevation).toBe(30);
    store.setAmbientIntensity(0.3);
    expect(useCitiesStore.getState().ambientIntensity).toBe(0.3);
    store.setFogColor('#ff0000');
    expect(useCitiesStore.getState().fogColor).toBe('#ff0000');
  });
});

describe('sunStudyStore actions completeness', () => {
  it('has all factory-generated setters', () => {
    const actions = useSunStudyStore.getState();
    const keys = [
      'setSunAngle',
      'setSunElevation',
      'setAmbientIntensity',
      'setDirectionalIntensity',
      'setTimeOfDay',
      'setTimeSpeed',
      'setCamLat',
      'setCamLon',
      'setCamZoom',
      'setCamPitch',
      'setCamBearing',
      'setShadowsEnabled',
      'setUseRealTime',
    ];
    for (const name of keys) {
      const desc = Object.getOwnPropertyDescriptor(actions, name);
      expect(desc).toBeDefined();
      expect(typeof desc!.value).toBe('function');
    }
  });
});
