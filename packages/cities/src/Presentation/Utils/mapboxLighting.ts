import type mapboxgl from 'mapbox-gl';

export interface FogParams {
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  fogColor: string;
}

export interface LightParams {
  sunAngle: number;
  sunElevation: number;
  enableShadows: boolean;
  ambientIntensity: number;
  directionalIntensity: number;
}

export function mapboxFog(map: mapboxgl.Map, { fogDensity, fogNear, fogFar, fogColor }: FogParams) {
  const fogRangeStart = Math.min(fogNear / 100, 20);
  const fogRangeEnd = Math.min(fogFar / 100, 20);
  const range: [number, number] = [
    Math.min(fogRangeStart, fogRangeEnd - 1),
    Math.max(fogRangeStart + 1, fogRangeEnd),
  ].map(v => Math.max(0, Math.min(v, 20))) as [number, number];

  map.setFog({
    range,
    color: fogColor,
    'horizon-blend': Math.min(fogDensity * 50, 0.5),
  });
}

export function mapboxSetLights(
  map: mapboxgl.Map,
  { sunAngle, sunElevation, enableShadows, ambientIntensity, directionalIntensity }: LightParams,
) {
  const isNight = sunElevation < 5;
  const polarDeg = Math.min(90, Math.max(0, 90 - sunElevation));

  map.setLights([
    {
      id: 'mapbox-ambient',
      type: 'ambient',
      properties: { intensity: isNight ? 0.05 : ambientIntensity },
    },
    {
      id: 'mapbox-directional',
      type: 'directional',
      properties: {
        intensity: isNight ? 0.15 : directionalIntensity,
        direction: [sunAngle, polarDeg],
        'cast-shadows': enableShadows && sunElevation > 5,
        'shadow-intensity': isNight ? 0 : 0.6,
      },
    },
  ]);
}
