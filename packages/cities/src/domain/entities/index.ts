/**
 * Domain entities barrel export
 */

export { Tensor } from './Tensor';
export type { RoofWeights, HeightConstraints, LotParams, NetworkConfig, RegionalProfile, Zone } from './RegionalProfile';
export { REGIONAL_PROFILES, getProfile, getProfileIds, validateRoofWeights } from './RegionalProfile';
export type { NeighborhoodStyle, HeightDistribution } from './RegionalProfile';
export type { ColourScheme } from './ColourScheme';
export { COLOUR_SCHEMES, getColourScheme, getSchemeIds, applyDefaults } from './ColourScheme';
export type { Building, BuildingAttributes, SerializedBuilding, SecurityLevel } from './Building';
export type { RoofType } from './Building';
export { createBuilding, serializeBuilding, deserializeBuilding } from './Building';