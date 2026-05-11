/**
 * Default PBR material properties for terrain and building meshes.
 * All values are in [0, 1] range.
 */
export const DEFAULT_MATERIAL_PROPS = {
  buildingRoughness: 0.7,
  buildingMetalness: 0.1,
  seaRoughness: 0.8,
  seaMetalness: 0.0,
  parksRoughness: 0.9,
  parksMetalness: 0.0,
  riverRoughness: 0.6,
  riverMetalness: 0.0,
  roadRoughness: 0.95,
  roadMetalness: 0.0,
} as const;
