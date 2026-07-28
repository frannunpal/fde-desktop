export interface FogParams {
  fogDensity: number;
  fogNear: number;
  fogFar: number;
  fogColor: string;
}

export interface LightParams {
  sunAngle: number;
  sunElevation: number;
  /** Whether Mapbox native shadows are enabled (read from shadow-settings node) */
  enableShadows: boolean;
  ambientIntensity: number;
  directionalIntensity: number;
}

/**
 * Smoothstep interpolation helper
 */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function mapboxFog(map: mapboxgl.Map, { fogDensity, fogNear, fogFar, fogColor }: FogParams) {
  // Validate fogColor — Mapbox rejects invalid hex strings
  const validColor = /^#[0-9a-fA-F]{6}$/.test(fogColor) ? fogColor : '#ffffff';
  const fogRangeStart = Math.min(fogNear / 100, 20);
  const fogRangeEnd = Math.min(fogFar / 100, 20);
  const range: [number, number] = [
    Math.min(fogRangeStart, fogRangeEnd - 1),
    Math.max(fogRangeStart + 1, fogRangeEnd),
  ].map(v => Math.max(0, Math.min(v, 20))) as [number, number];

  map.setFog({
    range,
    color: validColor,
    'horizon-blend': Math.min(fogDensity * 50, 0.5),
  });
}

export function mapboxSetLights(
  map: mapboxgl.Map,
  { sunAngle, sunElevation, enableShadows, ambientIntensity, directionalIntensity }: LightParams,
) {
  // Smooth transition between day and night using elevation
  // Day: elevation >= 10° (full sun)
  // Twilight: 10° to 0° (transition)
  // Night: elevation < 0° (below horizon)
  const dayFactor = smoothstep(0, 10, sunElevation);
  const nightFactor = 1 - dayFactor;

  // Ambient: day uses user setting, night uses minimal blue-ish light
  const ambientDay = Math.min(1, Math.max(0, ambientIntensity));
  const ambientNight = 0.02; // Research: 0.02-0.05 for night (starlight + skyglow)
  const finalAmbient = ambientDay * dayFactor + ambientNight * nightFactor;

  // Directional: day uses user setting, night uses very faint moonlight
  const dirDay = Math.min(1, Math.max(0, directionalIntensity));
  const dirNight = 0.08; // Research: moonlight is ~0.05-0.15
  const finalDirectional = dirDay * dayFactor + dirNight * nightFactor;

  // Polar angle for Mapbox: 0 = zenith, 90 = horizon
  // At elevation 90° (sun overhead) → polar 0° (straight up)
  // At elevation 0° (sun at horizon) → polar 90° (horizontal)
  const polarDeg = Math.min(90, Math.max(0, 90 - sunElevation));

  // Enable shadows only during day when there's meaningful directional light
  const shadowsEnabled = enableShadows && sunElevation > 5;

  map.setLights([
    {
      id: 'mapbox-ambient',
      type: 'ambient',
      properties: { intensity: Math.min(1, Math.max(0, finalAmbient)) },
    },
    {
      id: 'mapbox-directional',
      type: 'directional',
      properties: {
        intensity: Math.min(1, Math.max(0, finalDirectional)),
        direction: [((sunAngle % 360) + 360) % 360, polarDeg],
        'cast-shadows': shadowsEnabled,
        'shadow-intensity': dayFactor * 0.6, // Softer shadows during twilight
      },
    },
  ]);
}
