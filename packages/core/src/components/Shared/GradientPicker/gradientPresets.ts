import type { GradientConfig, GradientPreset } from '../../../utils/gradient';

export type { GradientConfig, GradientPreset };

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    name: 'Sunset',
    config: {
      type: 'linear',
      angle: 135,
      colors: [
        { color: '#667eea', position: 0 },
        { color: '#764ba2', position: 100 },
      ],
    },
  },
  {
    name: 'Ocean',
    config: {
      type: 'linear',
      angle: 135,
      colors: [
        { color: '#4facfe', position: 0 },
        { color: '#00f2fe', position: 100 },
      ],
    },
  },
  {
    name: 'Neon',
    config: {
      type: 'linear',
      angle: 45,
      colors: [
        { color: '#ff00cc', position: 0 },
        { color: '#333399', position: 100 },
      ],
    },
  },
  {
    name: 'Forest',
    config: {
      type: 'linear',
      angle: 135,
      colors: [
        { color: '#56ab2f', position: 0 },
        { color: '#a8e063', position: 100 },
      ],
    },
  },
  {
    name: 'Mercury',
    config: {
      type: 'radial',
      radialShape: 'circle',
      colors: [
        { color: '#333', position: 0 },
        { color: '#000', position: 100 },
      ],
    },
  },
  {
    name: 'Berry',
    config: {
      type: 'radial',
      radialShape: 'circle',
      colors: [
        { color: '#c33764', position: 0 },
        { color: '#1d2671', position: 100 },
      ],
    },
  },
  {
    name: 'Lime',
    config: {
      type: 'conic',
      colors: [
        { color: '#3a1c71', position: 0 },
        { color: '#d76d77', position: 15 },
        { color: '#ffaf7b', position: 30 },
        { color: '#f7f76e', position: 45 },
        { color: '#3a1c71', position: 360 },
      ],
    },
  },
  {
    name: 'Pride',
    config: {
      type: 'linear',
      angle: 90,
      colors: [
        { color: '#f0f', position: 0 },
        { color: '#f00', position: 14 },
        { color: '#fa0', position: 29 },
        { color: '#ff0', position: 43 },
        { color: '#0f0', position: 57 },
        { color: '#0ff', position: 71 },
        { color: '#00f', position: 86 },
        { color: '#50f', position: 100 },
      ],
    },
  },
  {
    name: 'Ice',
    config: {
      type: 'radial',
      radialShape: 'circle',
      colors: [
        { color: '#e0f7fa', position: 0 },
        { color: '#01579b', position: 100 },
      ],
      isDefault: true,
    },
  },
  {
    name: 'Fire',
    config: {
      type: 'linear',
      angle: 45,
      colors: [
        { color: '#ff4b1f', position: 0 },
        { color: '#ff9068', position: 100 },
      ],
    },
  },
  {
    name: 'Juice',
    config: {
      type: 'linear',
      angle: 135,
      colors: [
        { color: '#ee9ca7', position: 0 },
        { color: '#d299db', position: 100 },
      ],
    },
  },
];

export function getPresets() {
  return GRADIENT_PRESETS;
}

export function findDefaultPreset(): GradientPreset | undefined {
  return GRADIENT_PRESETS.find(p => p.config.isDefault === true);
}

export const SUNSET_CONFIG = GRADIENT_PRESETS[0].config;
