/**
 * HDR environment presets available from @react-three/drei Environment component.
 * Order matches the drei built-in preset list.
 */
export const ENVIRONMENT_PRESETS = [
  'apartment',
  'city',
  'dawn',
  'forest',
  'lobby',
  'night',
  'park',
  'studio',
  'sunset',
  'warehouse',
] as const;

export type EnvironmentPreset = (typeof ENVIRONMENT_PRESETS)[number];

/** Default preset index — 'city' at index 1 */
export const DEFAULT_ENVIRONMENT_PRESET_INDEX = 1;
