import { types } from '@theatre/core';

export interface TheatrePropertyConfig {
  min: number;
  max: number;
  defaultValue: number;
  storeSetter: string;
}

export const THEATRE_PROPERTIES = {
  sunAngle: { min: 0, max: 360, defaultValue: 225, storeSetter: 'setSunAngle' },
  sunElevation: { min: 0, max: 90, defaultValue: 45, storeSetter: 'setSunElevation' },
  ambientIntensity: { min: 0, max: 3, defaultValue: 0.6, storeSetter: 'setAmbientIntensity' },
  directionalIntensity: {
    min: 0,
    max: 3,
    defaultValue: 0.8,
    storeSetter: 'setDirectionalIntensity',
  },
} as const satisfies Record<string, TheatrePropertyConfig>;

export type TheatrePropertyKey = keyof typeof THEATRE_PROPERTIES;

export interface TheatreValues {
  sunAngle: number;
  sunElevation: number;
  ambientIntensity: number;
  directionalIntensity: number;
}

export const THEATRE_PROPERTY_KEYS = Object.keys(THEATRE_PROPERTIES) as TheatrePropertyKey[];

export function getTheatrePropertyKeys(): TheatrePropertyKey[] {
  return THEATRE_PROPERTY_KEYS;
}

export function generateTheatreObjectConfig(
  values: TheatreValues,
): Record<string, ReturnType<typeof types.number>> {
  const config: Record<string, ReturnType<typeof types.number>> = {};
  for (const key of THEATRE_PROPERTY_KEYS) {
    const { min, max } = THEATRE_PROPERTIES[key];
    config[key] = types.number(values[key], { range: [min, max] });
  }
  return config;
}

export function valuesAreEqual(a: TheatreValues, b: TheatreValues): boolean {
  const EPSILON = 0.01;
  return THEATRE_PROPERTY_KEYS.every(key => Math.abs(a[key] - b[key]) < EPSILON);
}

export function getDefaultValues(): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    values[key] = THEATRE_PROPERTIES[key].defaultValue;
  }
  return values;
}

export function buildTheatreValues(source: Record<string, number>): TheatreValues {
  const values: TheatreValues = {} as TheatreValues;
  for (const key of THEATRE_PROPERTY_KEYS) {
    values[key] = source[key];
  }
  return values;
}
