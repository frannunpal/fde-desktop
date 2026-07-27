import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mapboxFog, mapboxSetLights } from './mapboxLighting';
import type mapboxgl from 'mapbox-gl';

const makeMap = () =>
  ({
    setFog: vi.fn(),
    setLights: vi.fn(),
  }) as unknown as mapboxgl.Map;

describe('mapboxFog', () => {
  let map: mapboxgl.Map;

  beforeEach(() => {
    map = makeMap();
  });

  it('calls setFog with clamped range and horizon-blend', () => {
    mapboxFog(map, { fogDensity: 0.5, fogNear: 200, fogFar: 800, fogColor: '#aabbcc' });

    expect(map.setFog).toHaveBeenCalledOnce();
    const call = vi.mocked(map.setFog).mock.calls[0][0] as {
      range: [number, number];
      color: string;
      'horizon-blend': number;
    };
    expect(call.color).toBe('#aabbcc');
    expect(call['horizon-blend']).toBe(0.5); // min(fogDensity(0.5) * 50, 0.5) = min(25, 0.5) = 0.5
    expect(call.range[0]).toBeLessThan(call.range[1]);
  });

  it('clamps range values to [0, 20]', () => {
    mapboxFog(map, { fogDensity: 1, fogNear: 9999, fogFar: 9999, fogColor: '#fff' });

    const call = vi.mocked(map.setFog).mock.calls[0][0] as { range: [number, number] };
    expect(call.range[0]).toBeLessThanOrEqual(20);
    expect(call.range[1]).toBeLessThanOrEqual(20);
  });

  it('ensures range[0] < range[1] even when fogNear >= fogFar', () => {
    mapboxFog(map, { fogDensity: 0, fogNear: 500, fogFar: 100, fogColor: '#000' });

    const call = vi.mocked(map.setFog).mock.calls[0][0] as { range: [number, number] };
    expect(call.range[0]).toBeLessThan(call.range[1]);
  });

  it('clamps horizon-blend to 0.5 when fogDensity is large', () => {
    mapboxFog(map, { fogDensity: 100, fogNear: 100, fogFar: 200, fogColor: '#fff' });

    const call = vi.mocked(map.setFog).mock.calls[0][0] as { 'horizon-blend': number };
    expect(call['horizon-blend']).toBe(0.5);
  });
});

describe('mapboxSetLights', () => {
  let map: mapboxgl.Map;

  beforeEach(() => {
    map = makeMap();
  });

  it('sets ambient and directional lights', () => {
    mapboxSetLights(map, {
      sunAngle: 180,
      sunElevation: 45,
      enableShadows: true,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    expect(map.setLights).toHaveBeenCalledOnce();
    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      id: string;
      type: string;
      properties: Record<string, unknown>;
    }[];
    expect(lights).toHaveLength(2);
    expect(lights[0].id).toBe('mapbox-ambient');
    expect(lights[1].id).toBe('mapbox-directional');
  });

  it('uses day values when sunElevation >= 5', () => {
    mapboxSetLights(map, {
      sunAngle: 90,
      sunElevation: 30,
      enableShadows: true,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    expect(lights[0].properties.intensity).toBe(0.4);
    expect(lights[1].properties.intensity).toBe(0.8);
    expect(lights[1].properties['shadow-intensity']).toBe(0.6);
    expect(lights[1].properties['cast-shadows']).toBe(true);
  });

  it('uses night values when sunElevation < 5', () => {
    mapboxSetLights(map, {
      sunAngle: 0,
      sunElevation: 0,
      enableShadows: true,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    expect(lights[0].properties.intensity).toBe(0.02); // Research: 0.02 ambient night
    expect(lights[1].properties.intensity).toBe(0.08); // Research: 0.08 moon light
    expect(lights[1].properties['shadow-intensity']).toBe(0);
    expect(lights[1].properties['cast-shadows']).toBe(false);
  });

  it('disables shadows when enableShadows is false', () => {
    mapboxSetLights(map, {
      sunAngle: 90,
      sunElevation: 45,
      enableShadows: false,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    expect(lights[1].properties['cast-shadows']).toBe(false);
  });

  it('clamps polarDeg to [0, 90]', () => {
    mapboxSetLights(map, {
      sunAngle: 0,
      sunElevation: 100,
      enableShadows: false,
      ambientIntensity: 0.3,
      directionalIntensity: 0.5,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    const direction = lights[1].properties.direction as number[];
    expect(direction[1]).toBeGreaterThanOrEqual(0);
    expect(direction[1]).toBeLessThanOrEqual(90);
  });

  // ==========================================================================
  // Bugfix: smoothstep transition (antes: hard threshold en 5°)
  // ==========================================================================

  it('uses smoothstep transition at twilight (elevation=5°, half-day half-night)', () => {
    mapboxSetLights(map, {
      sunAngle: 90,
      sunElevation: 5,
      enableShadows: true,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    // At elevation=5: dayFactor=smoothstep(0,10,5)=0.5, nightFactor=0.5
    // ambient = 0.4*0.5 + 0.02*0.5 = 0.21
    // directional = 0.8*0.5 + 0.08*0.5 = 0.44
    expect(lights[0].properties.intensity).toBeCloseTo(0.21, 2);
    expect(lights[1].properties.intensity).toBeCloseTo(0.44, 2);
    // Shadows disabled during twilight (elevation > 5 is false)
    expect(lights[1].properties['cast-shadows']).toBe(false);
    // shadow-intensity ~ 0.5 * 0.6 = 0.3
    expect(lights[1].properties['shadow-intensity']).toBeCloseTo(0.3, 2);
  });

  it('smoothstep: at elevation=2° (mostly night, slight day bleed)', () => {
    mapboxSetLights(map, {
      sunAngle: 90,
      sunElevation: 2,
      enableShadows: true,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    // dayFactor = smoothstep(0, 10, 2) = t=0.2, 0.2²*(3-2*0.2) = 0.04*2.6 = 0.104
    // ambient = 0.4*0.104 + 0.02*0.896 ≈ 0.06
    // directional = 0.8*0.104 + 0.08*0.896 ≈ 0.155
    expect(lights[0].properties.intensity).toBeCloseTo(0.06, 2);
    expect(lights[1].properties.intensity).toBeCloseTo(0.155, 2);
    expect(lights[1].properties['cast-shadows']).toBe(false);
    expect(lights[1].properties['shadow-intensity']).toBeCloseTo(0.104 * 0.6, 2);
  });

  it('smoothstep: at elevation=10° (full day, no night influence)', () => {
    mapboxSetLights(map, {
      sunAngle: 90,
      sunElevation: 10,
      enableShadows: true,
      ambientIntensity: 0.4,
      directionalIntensity: 0.8,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    expect(lights[0].properties.intensity).toBe(0.4);
    expect(lights[1].properties.intensity).toBe(0.8);
    expect(lights[1].properties['cast-shadows']).toBe(true);
    expect(lights[1].properties['shadow-intensity']).toBeCloseTo(0.6, 2);
  });

  it('smoothstep: at elevation=8° (near-day, slight night bleed)', () => {
    mapboxSetLights(map, {
      sunAngle: 180,
      sunElevation: 8,
      enableShadows: true,
      ambientIntensity: 0.5,
      directionalIntensity: 1.0,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    // dayFactor = smoothstep(0,10,8), t=0.8, 0.64*1.4 = 0.896
    // ambient = 0.5*0.896 + 0.02*0.104 = 0.448 + 0.00208 = 0.450
    // directional = 1.0*0.896 + 0.08*0.104 = 0.896 + 0.00832 = 0.904
    expect(lights[0].properties.intensity).toBeCloseTo(0.45, 2);
    expect(lights[1].properties.intensity).toBeCloseTo(0.904, 2);
    // elevation 8 > 5 → shadows enabled
    expect(lights[1].properties['cast-shadows']).toBe(true);
    expect(lights[1].properties['shadow-intensity']).toBeCloseTo(0.896 * 0.6, 2);
  });

  it('smoothstep: at negative elevation (deep night)', () => {
    mapboxSetLights(map, {
      sunAngle: 90,
      sunElevation: -10,
      enableShadows: true,
      ambientIntensity: 0.5,
      directionalIntensity: 1.0,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    // dayFactor = smoothstep(0,10,-10) = 0 (t clamped to 0)
    expect(lights[0].properties.intensity).toBe(0.02);
    expect(lights[1].properties.intensity).toBe(0.08);
    expect(lights[1].properties['cast-shadows']).toBe(false);
    expect(lights[1].properties['shadow-intensity']).toBe(0);
  });

  it('night ambient is 0.02 (research: 0.02-0.05 for starlight + skyglow)', () => {
    mapboxSetLights(map, {
      sunAngle: 0,
      sunElevation: -5,
      enableShadows: false,
      ambientIntensity: 0.3,
      directionalIntensity: 0.5,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    expect(lights[0].properties.intensity).toBe(0.02);
  });

  it('night directional is 0.08 (research: moonlight ~0.05-0.15)', () => {
    mapboxSetLights(map, {
      sunAngle: 0,
      sunElevation: -5,
      enableShadows: false,
      ambientIntensity: 0.3,
      directionalIntensity: 0.5,
    });

    const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
      properties: Record<string, unknown>;
    }[];
    expect(lights[1].properties.intensity).toBe(0.08);
  });

  // ==========================================================================
  // Bugfix: shadow-intensity now fades during twilight (antes: brusco 0 / 0.6)
  // ==========================================================================

  it('shadow-intensity fades from 0 to 0.6 as elevation goes from 0 to 10', () => {
    const configs = [
      { elevation: 0, expectedFactor: 0 },
      { elevation: 2, expectedFactor: 0.104 },
      { elevation: 5, expectedFactor: 0.5 },
      { elevation: 8, expectedFactor: 0.896 },
      { elevation: 10, expectedFactor: 1.0 },
    ];

    for (const { elevation, expectedFactor } of configs) {
      vi.clearAllMocks();
      mapboxSetLights(map, {
        sunAngle: 90,
        sunElevation: elevation,
        enableShadows: true,
        ambientIntensity: 0.3,
        directionalIntensity: 0.5,
      });

      const lights = vi.mocked(map.setLights).mock.calls[0][0] as {
        properties: Record<string, unknown>;
      }[];
      const expectedShadowIntensity = expectedFactor * 0.6;
      expect(lights[1].properties['shadow-intensity']).toBeCloseTo(expectedShadowIntensity, 2);
    }
  });
});
