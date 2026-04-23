import { describe, it, expect } from 'vitest';
import {
  ENVIRONMENT_PRESETS,
  DEFAULT_ENVIRONMENT_PRESET_INDEX,
} from './environmentPresets';
import { DEFAULT_Z_LEVELS } from './zLevels';
import { DEFAULT_ROAD_WIDTHS } from './roadWidths';
import { DEFAULT_MATERIAL_PROPS } from './materialDefaults';

describe('ENVIRONMENT_PRESETS', () => {
  it('has 10 presets', () => {
    expect(ENVIRONMENT_PRESETS.length).toBe(10);
  });

  it('index 1 is city (matches DEFAULT_ENVIRONMENT_PRESET_INDEX)', () => {
    expect(ENVIRONMENT_PRESETS[DEFAULT_ENVIRONMENT_PRESET_INDEX]).toBe('city');
  });

  it('contains all expected presets', () => {
    expect(ENVIRONMENT_PRESETS).toContain('apartment');
    expect(ENVIRONMENT_PRESETS).toContain('warehouse');
    expect(ENVIRONMENT_PRESETS).toContain('sunset');
  });
});

describe('DEFAULT_Z_LEVELS', () => {
  it('ground < parks < sea < river < minorRoads < majorRoads < mainRoads', () => {
    const z = DEFAULT_Z_LEVELS;
    expect(z.ground).toBeLessThan(z.parks);
    expect(z.parks).toBeLessThan(z.sea);
    expect(z.sea).toBeLessThan(z.river);
    expect(z.river).toBeLessThan(z.minorRoads);
    expect(z.minorRoads).toBeLessThan(z.majorRoads);
    expect(z.majorRoads).toBeLessThan(z.mainRoads);
  });

  it('buildingsOffset is the highest layer', () => {
    const z = DEFAULT_Z_LEVELS;
    expect(z.mainRoads).toBeLessThan(z.buildingsOffset);
  });
});

describe('DEFAULT_ROAD_WIDTHS', () => {
  it('main road is widest', () => {
    expect(DEFAULT_ROAD_WIDTHS.main).toBeGreaterThan(DEFAULT_ROAD_WIDTHS.major);
    expect(DEFAULT_ROAD_WIDTHS.major).toBeGreaterThan(DEFAULT_ROAD_WIDTHS.minor);
  });
});

describe('DEFAULT_MATERIAL_PROPS', () => {
  it('all roughness values are in [0, 1] range', () => {
    const p = DEFAULT_MATERIAL_PROPS;
    for (const [key, value] of Object.entries(p)) {
      if (key.includes('Roughness') || key.includes('Metalness')) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });

  it('roads have highest roughness (non-reflective asphalt)', () => {
    expect(DEFAULT_MATERIAL_PROPS.roadRoughness).toBeGreaterThan(
      DEFAULT_MATERIAL_PROPS.buildingRoughness,
    );
  });
});
