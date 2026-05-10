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
    expect(lights[0].properties.intensity).toBe(0.05);
    expect(lights[1].properties.intensity).toBe(0.15);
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
});
