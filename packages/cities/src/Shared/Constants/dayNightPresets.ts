/**
 * Day/Night Presets - Visual parameters for each time of day
 *
 * @see docs/plans/2026-05-01-cities-3d-lighting.md - FASE 1
 */

export interface TimeOfDayPreset {
  hour: number;
  name: string;
  nameEs: string;
  skyTurbidity: number;
  skyRayleigh: number;
  skyMieCoefficient: number;
  skyMieDirectionalG: number;
  sunColor: [number, number, number];
  sunIntensity: number;
  ambientColor: [number, number, number];
  ambientIntensity: number;
  skyLightColor: [number, number, number];
  groundLightColor: [number, number, number];
  hemisphereIntensity: number;
  fogDensity: number;
  fogColor: [number, number, number];
  bloomIntensity: number;
  bloomThreshold: number;
  bloomSmoothing: number;
  toneMappingExposure: number;
  starsOpacity: number;
}

export const TIME_OF_DAY_PRESETS: TimeOfDayPreset[] = [
  {
    hour: 0, name: 'Midnight', nameEs: 'Medianoche',
    skyTurbidity: 15, skyRayleigh: 0.5, skyMieCoefficient: 0, skyMieDirectionalG: 0.8,
    sunColor: [0.3, 0.35, 0.5], sunIntensity: 0.05,
    ambientColor: [0.05, 0.05, 0.15], ambientIntensity: 0.1,
    skyLightColor: [0.05, 0.05, 0.15], groundLightColor: [0.02, 0.02, 0.05], hemisphereIntensity: 0.15,
    fogDensity: 0.0008, fogColor: [0.03, 0.03, 0.08],
    bloomIntensity: 1.5, bloomThreshold: 0.3, bloomSmoothing: 0.9,
    toneMappingExposure: 0.3, starsOpacity: 1.0,
  },
  {
    hour: 5, name: 'Dawn', nameEs: 'Amanecer',
    skyTurbidity: 12, skyRayleigh: 4, skyMieCoefficient: 0.008, skyMieDirectionalG: 0.75,
    sunColor: [1.0, 0.6, 0.3], sunIntensity: 0.15,
    ambientColor: [0.3, 0.35, 0.5], ambientIntensity: 0.2,
    skyLightColor: [0.3, 0.4, 0.6], groundLightColor: [0.3, 0.2, 0.15], hemisphereIntensity: 0.25,
    fogDensity: 0.0012, fogColor: [0.5, 0.4, 0.35],
    bloomIntensity: 1.2, bloomThreshold: 0.4, bloomSmoothing: 0.85,
    toneMappingExposure: 0.4, starsOpacity: 0.3,
  },
  {
    hour: 6.5, name: 'Sunrise', nameEs: 'Salida del Sol',
    skyTurbidity: 10, skyRayleigh: 4.5, skyMieCoefficient: 0.01, skyMieDirectionalG: 0.7,
    sunColor: [1.0, 0.75, 0.4], sunIntensity: 0.5,
    ambientColor: [0.8, 0.6, 0.4], ambientIntensity: 0.3,
    skyLightColor: [0.9, 0.7, 0.5], groundLightColor: [0.4, 0.3, 0.2], hemisphereIntensity: 0.4,
    fogDensity: 0.0006, fogColor: [0.9, 0.75, 0.6],
    bloomIntensity: 0.8, bloomThreshold: 0.6, bloomSmoothing: 0.9,
    toneMappingExposure: 0.6, starsOpacity: 0,
  },
  {
    hour: 7.5, name: 'Golden Hour Morning', nameEs: 'Hora Dorada Matutina',
    skyTurbidity: 6, skyRayleigh: 3.5, skyMieCoefficient: 0.005, skyMieDirectionalG: 0.75,
    sunColor: [1.0, 0.9, 0.7], sunIntensity: 1.0,
    ambientColor: [0.9, 0.8, 0.6], ambientIntensity: 0.35,
    skyLightColor: [0.9, 0.85, 0.7], groundLightColor: [0.35, 0.25, 0.15], hemisphereIntensity: 0.45,
    fogDensity: 0.0004, fogColor: [0.95, 0.9, 0.8],
    bloomIntensity: 0.5, bloomThreshold: 0.7, bloomSmoothing: 0.9,
    toneMappingExposure: 0.7, starsOpacity: 0,
  },
  {
    hour: 9, name: 'Morning', nameEs: 'Mañana',
    skyTurbidity: 4, skyRayleigh: 2.5, skyMieCoefficient: 0.003, skyMieDirectionalG: 0.8,
    sunColor: [1.0, 0.95, 0.85], sunIntensity: 1.2,
    ambientColor: [0.7, 0.75, 0.8], ambientIntensity: 0.35,
    skyLightColor: [0.7, 0.8, 0.95], groundLightColor: [0.3, 0.25, 0.2], hemisphereIntensity: 0.5,
    fogDensity: 0.0002, fogColor: [0.85, 0.9, 0.95],
    bloomIntensity: 0.3, bloomThreshold: 0.8, bloomSmoothing: 0.95,
    toneMappingExposure: 0.85, starsOpacity: 0,
  },
  {
    hour: 12, name: 'Midday', nameEs: 'Mediodía',
    skyTurbidity: 2, skyRayleigh: 2, skyMieCoefficient: 0.002, skyMieDirectionalG: 0.85,
    sunColor: [1.0, 1.0, 0.98], sunIntensity: 1.5,
    ambientColor: [0.8, 0.85, 0.9], ambientIntensity: 0.4,
    skyLightColor: [0.6, 0.75, 0.95], groundLightColor: [0.35, 0.3, 0.25], hemisphereIntensity: 0.55,
    fogDensity: 0.0001, fogColor: [0.9, 0.95, 1.0],
    bloomIntensity: 0.2, bloomThreshold: 0.85, bloomSmoothing: 0.95,
    toneMappingExposure: 1.0, starsOpacity: 0,
  },
  {
    hour: 15, name: 'Afternoon', nameEs: 'Tarde',
    skyTurbidity: 3, skyRayleigh: 2.2, skyMieCoefficient: 0.003, skyMieDirectionalG: 0.8,
    sunColor: [1.0, 0.98, 0.9], sunIntensity: 1.3,
    ambientColor: [0.75, 0.8, 0.85], ambientIntensity: 0.38,
    skyLightColor: [0.65, 0.75, 0.9], groundLightColor: [0.35, 0.28, 0.2], hemisphereIntensity: 0.52,
    fogDensity: 0.0002, fogColor: [0.92, 0.9, 0.85],
    bloomIntensity: 0.25, bloomThreshold: 0.82, bloomSmoothing: 0.94,
    toneMappingExposure: 0.9, starsOpacity: 0,
  },
  {
    hour: 18, name: 'Golden Hour Evening', nameEs: 'Hora Dorada Vespertina',
    skyTurbidity: 6, skyRayleigh: 3.5, skyMieCoefficient: 0.006, skyMieDirectionalG: 0.7,
    sunColor: [1.0, 0.85, 0.5], sunIntensity: 0.9,
    ambientColor: [0.9, 0.7, 0.5], ambientIntensity: 0.35,
    skyLightColor: [0.95, 0.8, 0.6], groundLightColor: [0.4, 0.3, 0.2], hemisphereIntensity: 0.45,
    fogDensity: 0.0005, fogColor: [0.95, 0.85, 0.7],
    bloomIntensity: 0.6, bloomThreshold: 0.65, bloomSmoothing: 0.9,
    toneMappingExposure: 0.7, starsOpacity: 0,
  },
  {
    hour: 19.5, name: 'Sunset', nameEs: 'Puesta de Sol',
    skyTurbidity: 10, skyRayleigh: 5, skyMieCoefficient: 0.01, skyMieDirectionalG: 0.65,
    sunColor: [1.0, 0.5, 0.2], sunIntensity: 0.6,
    ambientColor: [0.8, 0.5, 0.3], ambientIntensity: 0.25,
    skyLightColor: [0.9, 0.6, 0.4], groundLightColor: [0.3, 0.15, 0.1], hemisphereIntensity: 0.38,
    fogDensity: 0.0008, fogColor: [0.85, 0.5, 0.3],
    bloomIntensity: 1.0, bloomThreshold: 0.5, bloomSmoothing: 0.88,
    toneMappingExposure: 0.6, starsOpacity: 0,
  },
  {
    hour: 20.5, name: 'Dusk', nameEs: 'Crepúsculo',
    skyTurbidity: 12, skyRayleigh: 4, skyMieCoefficient: 0.008, skyMieDirectionalG: 0.7,
    sunColor: [0.4, 0.5, 0.7], sunIntensity: 0.2,
    ambientColor: [0.3, 0.35, 0.5], ambientIntensity: 0.18,
    skyLightColor: [0.3, 0.35, 0.55], groundLightColor: [0.15, 0.12, 0.1], hemisphereIntensity: 0.22,
    fogDensity: 0.001, fogColor: [0.25, 0.28, 0.4],
    bloomIntensity: 1.2, bloomThreshold: 0.4, bloomSmoothing: 0.85,
    toneMappingExposure: 0.45, starsOpacity: 0.5,
  },
  {
    hour: 23, name: 'Late Night', nameEs: 'Noche',
    skyTurbidity: 15, skyRayleigh: 0.5, skyMieCoefficient: 0, skyMieDirectionalG: 0.8,
    sunColor: [0.2, 0.25, 0.4], sunIntensity: 0.02,
    ambientColor: [0.05, 0.05, 0.12], ambientIntensity: 0.08,
    skyLightColor: [0.04, 0.04, 0.12], groundLightColor: [0.01, 0.01, 0.02], hemisphereIntensity: 0.1,
    fogDensity: 0.0006, fogColor: [0.02, 0.02, 0.06],
    bloomIntensity: 1.8, bloomThreshold: 0.25, bloomSmoothing: 0.92,
    toneMappingExposure: 0.25, starsOpacity: 1.0,
  },
];

export const DEFAULT_PRESET = TIME_OF_DAY_PRESETS.find((p) => p.hour === 12)!;

export function getPresetByHour(hour: number): TimeOfDayPreset {
  const exact = TIME_OF_DAY_PRESETS.find((p) => Math.abs(p.hour - hour) < 0.01);
  if (exact) return exact;
  return TIME_OF_DAY_PRESETS.reduce((closest, preset) => {
    const currentDiff = Math.abs(closest.hour - hour);
    const presetDiff = Math.abs(preset.hour - hour);
    return presetDiff < currentDiff ? preset : closest;
  });
}