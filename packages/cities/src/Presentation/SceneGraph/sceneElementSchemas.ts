// ============================================================================
// Scene Element Schemas — Schema-driven definitions for all scene node types
//
// Each schema describes:
//   - What properties the element exposes (kind, label, default, min/max/step)
//   - How to materialize it in deck.gl (layers, lights)
//   - How to apply Mapbox native effects (terrain, fog)
//   - Shadow configuration
//   - Default shader injection hooks
// ============================================================================

import { AmbientLight, DirectionalLight, PointLight, _CameraLight, _SunLight } from '@deck.gl/core';
import { GeoJsonLayer, SolidPolygonLayer } from '@deck.gl/layers';
import type { Layer } from '@deck.gl/core';
import type { SceneContext, SceneNode, CssEffect } from './types';
import { hexToRgb } from './colorUtils';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';

// Light type union for schema definitions
type Light =
  | AmbientLight
  | DirectionalLight
  | PointLight
  | InstanceType<typeof _CameraLight>
  | InstanceType<typeof _SunLight>;

// ============================================================================
// Types
// ============================================================================

export type PropKind = 'number' | 'boolean' | 'color' | 'vector3' | 'select' | 'text';

export interface PropSchema {
  kind: PropKind;
  label: string;
  default: unknown;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
}

export interface MapboxEffect {
  type: string;
  [key: string]: unknown;
}

export interface ShadowConfig {
  lightDirection: [number, number, number];
  bias: number;
  mapSize: number;
  intensity: number;
}

export interface SceneElementSchema {
  type: string;
  label: string;
  icon: string;
  category: 'environment' | 'light' | 'mesh' | 'effect' | 'camera' | 'custom';
  properties: Record<string, PropSchema>;
  toDeckGlLayers?(node: SceneNode, ctx: SceneContext): Layer[];
  toDeckGlLights?(node: SceneNode, _ctx: SceneContext): Light[];
  toMapboxEffects?(node: SceneNode, _ctx: SceneContext): MapboxEffect[];
  toShadowConfig?(node: SceneNode): ShadowConfig | null;
  toCssEffects?(node: SceneNode): CssEffect[];
  defaultInject?: Record<string, string>;
}

// ============================================================================
// Schema definitions
// ============================================================================

export const SCENE_ELEMENT_SCHEMAS: Record<string, SceneElementSchema> = {
  // ── Ambient Light ─────────────────────────────────────────────────────────
  'ambient-light': {
    type: 'ambient-light',
    label: 'Ambient Light',
    icon: '💡',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffffff' },
      intensity: {
        kind: 'number',
        label: 'Intensity',
        default: 1.0, // paired with material.ambient=0.3 gives 0.3 base ambient
        min: 0,
        max: 3,
        step: 0.05,
      },
    },
    toDeckGlLights(node, ctx) {
      // Night dimming: ambient light reduces as sun sets, but never fully off.
      // When DayNightCycle is active (sunElevation provided), the intensity
      // is already animated with night attenuation baked in — apply directly.
      // Fall back to nightFactor only for static/manual setups without sun context.
      const nightFactor =
        ctx.sunElevation !== undefined
          ? 1
          : Math.max(0.2, Math.min(1, (0 + 5) / 10)); // static fallback
      const adjustedIntensity = (node.values.intensity as number) * nightFactor;
      // Dynamic ambient color: blue at night, white at day
      const color =
        ctx.sunElevation !== undefined
          ? hexToRgb(SunCalculationService.getAmbientColor(ctx.sunElevation))
          : hexToRgb(node.values.color as string);
      return [
        new AmbientLight({
          color,
          intensity: adjustedIntensity,
        }),
      ];
    },
  },

  // ── Directional Light ─────────────────────────────────────────────────────
  'directional-light': {
    type: 'directional-light',
    label: 'Directional Light',
    icon: '☀️',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffee88' },
      intensity: {
        kind: 'number',
        label: 'Intensity',
        default: 1.5, // Research: 0.5-2.0, más contraste = más drama
        min: 0,
        max: 10,
        step: 0.1,
      },
      directionX: {
        kind: 'number',
        label: 'Dir X',
        default: 0.5,
        min: -1,
        max: 1,
        step: 0.01,
      },
      directionY: {
        kind: 'number',
        label: 'Dir Y',
        default: -1,
        min: -1,
        max: 1,
        step: 0.01,
      },
      directionZ: {
        kind: 'number',
        label: 'Dir Z',
        default: 0.3,
        min: -1,
        max: 1,
        step: 0.01,
      },
      castShadow: {
        kind: 'boolean',
        label: 'Cast Shadows',
        default: false,
      },
      shadowBias: {
        kind: 'number',
        label: 'Shadow Bias',
        default: -0.001,
        min: -1,
        max: 1,
        step: 0.001,
      },
    },
    toDeckGlLights(node, ctx) {
      // NOTE: _shadow is intentionally NOT passed — deck.gl 9.3.2 _shadow
      // is incompatible with SolidPolygonLayer/GeoJsonLayer (known bug #6924/#1937).
      // Shadow mapping will be handled by a custom ShadowMapEffect pipeline.

      // Use dynamic sun direction from scene context when available.
      // NOTE: getSunDirection returns FROM-scene-TO-sun in Y-up [East, Up, North].
      // Deck.gl common space is Z-up [East, South, Up]. We swap Y↔Z and negate
      // to convert: scene→sun (Y-up) → light→scene (Z-up) for DirectionalLight.
      // The phong shader negates it again internally: -direction = scene→sun (Z-up).
      const rawDir = ctx.getSunDirection?.();
      const direction: [number, number, number] = rawDir
        ? ([-rawDir[0], -rawDir[2], -rawDir[1]] as [number, number, number]) // Y-up→Z-up: swap Y↔Z, negate for light→scene
        : [
            node.values.directionX as number,
            node.values.directionY as number,
            node.values.directionZ as number,
          ];

      // Use dynamic sun color from SunCalc when elevation is available,
      // otherwise fall back to the scene node's static color.
      const color =
        ctx.sunElevation !== undefined
          ? hexToRgb(SunCalculationService.getSunColor(ctx.sunElevation))
          : hexToRgb(node.values.color as string);

      // Night dimming: directional light fades out as sun sets.
      // When DayNightCycle is active (sunElevation provided), the intensity
      // is already animated with night attenuation baked in — apply directly.
      // Fall back to nightFactor only for static/manual setups without sun context.
      const nightFactor =
        ctx.sunElevation !== undefined
          ? 1
          : Math.max(0, Math.min(1, (0 + 5) / 10)); // static fallback
      const adjustedIntensity = (node.values.intensity as number) * nightFactor;

      return [
        new DirectionalLight({
          color,
          intensity: adjustedIntensity,
          direction,
          _shadow: true,
        } as any),
      ];
    },
    toShadowConfig(node) {
      if (!node.values.castShadow) return null;
      // Static direction values are already in Z-up (DirectionalLight convention).
      // ShadowMapEffect expects scene→sun direction, so we negate.
      const dx = -(node.values.directionX as number);
      const dy = -(node.values.directionY as number);
      const dz = -(node.values.directionZ as number);
      return {
        lightDirection: [dx, dy, dz] as [number, number, number],
        bias: node.values.shadowBias as number,
        mapSize: 2048,
        intensity: 0.6,
      };
    },
  },

  // ── Point Light ───────────────────────────────────────────────────────────
  'point-light': {
    type: 'point-light',
    label: 'Point Light',
    icon: '🔦',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffffff' },
      intensity: {
        kind: 'number',
        label: 'Intensity',
        default: 1.0,
        min: 0,
        max: 10,
        step: 0.1,
      },
      positionX: {
        kind: 'number',
        label: 'Pos X',
        default: 0,
        min: -500,
        max: 500,
        step: 1,
      },
      positionY: {
        kind: 'number',
        label: 'Pos Y',
        default: 0,
        min: -500,
        max: 500,
        step: 1,
      },
      positionZ: {
        kind: 'number',
        label: 'Pos Z',
        default: 50,
        min: 0,
        max: 500,
        step: 1,
      },
      attenuation: {
        kind: 'number',
        label: 'Attenuation',
        default: 0,
        min: 0,
        max: 1,
        step: 0.01,
      },
    },
    toDeckGlLights(node, _ctx) {
      return [
        new PointLight({
          color: hexToRgb(node.values.color as string),
          intensity: node.values.intensity as number,
          position: [
            node.values.positionX as number,
            node.values.positionY as number,
            node.values.positionZ as number,
          ],
          attenuation: [1, node.values.attenuation as number, 0],
        }),
      ];
    },
  },

  // ── Camera Light ──────────────────────────────────────────────────────────
  'camera-light': {
    type: 'camera-light',
    label: 'Camera Light',
    icon: '📷',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffffff' },
      intensity: {
        kind: 'number',
        label: 'Intensity',
        default: 1.0,
        min: 0,
        max: 10,
        step: 0.1,
      },
    },
    toDeckGlLights(node, _ctx) {
      return [
        new _CameraLight({
          color: hexToRgb(node.values.color as string),
          intensity: node.values.intensity as number,
        }),
      ];
    },
  },

  // ── Sun Light ─────────────────────────────────────────────────────────────
  'sun-light': {
    type: 'sun-light',
    label: 'Sun Light',
    icon: '☀️',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffee88' },
      intensity: {
        kind: 'number',
        label: 'Intensity',
        default: 1.0,
        min: 0,
        max: 10,
        step: 0.1,
      },
      castShadow: {
        kind: 'boolean',
        label: 'Cast Shadows',
        default: false,
      },
    },
    toDeckGlLights(node, ctx) {
      const timestamp = ctx.sunElevation !== undefined ? new Date() : Date.now();
      return [
        new _SunLight({
          color: hexToRgb(node.values.color as string),
          intensity: node.values.intensity as number,
          timestamp,
          _shadow: node.values.castShadow as boolean,
        }),
      ];
    },
  },

  // ── Building Mesh ─────────────────────────────────────────────────────────
  'building-mesh': {
    type: 'building-mesh',
    label: 'Buildings',
    icon: '🏢',
    category: 'mesh',
    properties: {
      opacity: {
        kind: 'number',
        label: 'Opacity',
        default: 1,
        min: 0,
        max: 1,
        step: 0.05,
      },
      color: { kind: 'color', label: 'Tint', default: '#888899' },
      wireframe: {
        kind: 'boolean',
        label: 'Wireframe',
        default: true,
      },
      wireframeColor: {
        kind: 'color',
        label: 'Wireframe Color',
        default: '#4a4a55',
      },
      ambient: {
        kind: 'number',
        label: 'Ambient',
        default: 0.3,
        min: 0,
        max: 1,
        step: 0.05,
      },
      diffuse: {
        kind: 'number',
        label: 'Diffuse',
        default: 0.7,
        min: 0,
        max: 1,
        step: 0.05,
      },
      shininess: {
        kind: 'number',
        label: 'Shininess',
        default: 0,
        min: 0,
        max: 1,
        step: 0.05,
      },
    },
    toDeckGlLayers(node, ctx) {
      const geoJson = ctx.geoJsonData?.buildings;
      if (!geoJson) return [];
      const features = (geoJson as any).features ?? [];
      const opacity = (node.values.opacity as number) ?? 1;
      const tint = hexToRgb((node.values.color as string) ?? '#888899');
      const wireframe = (node.values.wireframe as boolean) ?? false;
      const wfColor = hexToRgb((node.values.wireframeColor as string) ?? '#4a4a55');
      const ambient = (node.values.ambient as number) ?? 0.3;
      const diffuse = (node.values.diffuse as number) ?? 0.7;
      const shininess = (node.values.shininess as number) ?? 0;
      return [
        new SolidPolygonLayer({
          id: `buildings-${node.id}`,
          data: features,
          extruded: true,
          wireframe,
          shadowEnabled: true,
          getPolygon: (f: any) => f.geometry.coordinates[0] as [number, number][],
          getElevation: (f: any) => f.properties.height,
          getFillColor: () => [tint[0], tint[1], tint[2], Math.round(255 * opacity)],
          // Wireframe: use wireframeColor when enabled, fall back to fill color otherwise.
          // getLineColor must ALWAYS be a function (deck.gl 9.3.2 bug).
          getLineColor: () => {
            if (wireframe) {
              return [wfColor[0], wfColor[1], wfColor[2], 255];
            }
            return [tint[0], tint[1], tint[2], Math.round(255 * opacity)];
          },
          getLineWidth: 2,
          lineWidthUnits: 'pixels',
          updateTriggers: {
            getFillColor: [opacity, tint],
            getLineColor: [wireframe, opacity, tint],
          },
          material: { ambient, diffuse, shininess },
        }),
      ];
    },
    defaultInject: {
      'fs:DECKGL_FILTER_COLOR': '// custom building shader code here',
    },
  },

  // ── Road Mesh ─────────────────────────────────────────────────────────────
  'road-mesh': {
    type: 'road-mesh',
    label: 'Roads',
    icon: '🛣️',
    category: 'mesh',
    properties: {
      opacity: {
        kind: 'number',
        label: 'Opacity',
        default: 1,
        min: 0,
        max: 1,
        step: 0.05,
      },
      color: { kind: 'color', label: 'Color', default: '#aaaaaa' },
      lineWidth: {
        kind: 'number',
        label: 'Line Width',
        default: 2,
        min: 0.5,
        max: 20,
        step: 0.5,
      },
      sunBrightness: {
        kind: 'boolean',
        label: 'Sun Brightness',
        default: true,
      },
    },
    toDeckGlLayers(node, ctx) {
      const data = ctx.geoJsonData?.roads as any;
      if (!data) return [];
      const opacity = (node.values.opacity as number) ?? 1;
      const color = hexToRgb((node.values.color as string) ?? '#aaaaaa');
      const sunBrightness = (node.values.sunBrightness as boolean) ?? true;
      // Modulate road brightness by sun elevation for day/night cycle.
      // PathLayer doesn't support PBR material, so we simulate lighting via color.
      const sunFactor =
        sunBrightness && ctx.sunElevation !== undefined
          ? Math.max(0.35, Math.min(1, (ctx.sunElevation + 15) / 25))
          : 1;
      return [
        new GeoJsonLayer({
          id: `roads-${node.id}`,
          data,
          lineWidthUnits: 'pixels',
          getLineColor: () => [
            Math.round(color[0] * sunFactor),
            Math.round(color[1] * sunFactor),
            Math.round(color[2] * sunFactor),
            Math.round(255 * opacity),
          ],
          getLineWidth: (node.values.lineWidth as number) ?? 2,
          updateTriggers: { getLineColor: [opacity, color, sunBrightness, ctx.sunElevation] },
        }),
      ];
    },
  },

  // ── Park Mesh ─────────────────────────────────────────────────────────────
  'park-mesh': {
    type: 'park-mesh',
    label: 'Parks',
    icon: '🌳',
    category: 'mesh',
    properties: {
      opacity: {
        kind: 'number',
        label: 'Opacity',
        default: 1,
        min: 0,
        max: 1,
        step: 0.05,
      },
      color: { kind: 'color', label: 'Color', default: '#50a050' },
      extruded: {
        kind: 'boolean',
        label: 'Extruded',
        default: true,
      },
      elevation: {
        kind: 'number',
        label: 'Elevation',
        default: 0.3,
        min: 0,
        max: 10,
        step: 0.1,
      },
      ambient: {
        kind: 'number',
        label: 'Ambient',
        default: 0.3,
        min: 0,
        max: 1,
        step: 0.05,
      },
      diffuse: {
        kind: 'number',
        label: 'Diffuse',
        default: 0.7,
        min: 0,
        max: 1,
        step: 0.05,
      },
      shininess: {
        kind: 'number',
        label: 'Shininess',
        default: 0,
        min: 0,
        max: 1,
        step: 0.05,
      },
      wireframe: {
        kind: 'boolean',
        label: 'Wireframe',
        default: false,
      },
    },
    toDeckGlLayers(node, ctx) {
      const data = ctx.geoJsonData?.parks as any;
      if (!data) return [];
      const opacity = (node.values.opacity as number) ?? 1;
      const color = hexToRgb((node.values.color as string) ?? '#50a050');
      const extruded = (node.values.extruded as boolean) ?? true;
      const elevation = (node.values.elevation as number) ?? 0.3;
      const ambient = (node.values.ambient as number) ?? 0.3;
      const diffuse = (node.values.diffuse as number) ?? 0.7;
      const shininess = (node.values.shininess as number) ?? 0;
      const wireframe = (node.values.wireframe as boolean) ?? false;
      const fillColor: [number, number, number, number] = [
        color[0],
        color[1],
        color[2],
        Math.round(255 * opacity * 0.6),
      ];
      return [
        new GeoJsonLayer({
          id: `parks-${node.id}`,
          data,
          filled: true,
          extruded,
          shadowEnabled: true,
          getElevation: elevation,
          getFillColor: fillColor,
          wireframe,
          getLineColor: () => fillColor,
          getLineWidth: 1,
          lineWidthUnits: 'pixels',
          material: { ambient, diffuse, shininess },
          updateTriggers: {
            getFillColor: [opacity, color],
            getLineColor: [wireframe, opacity, color],
            getElevation: [elevation],
          },
        }),
      ];
    },
  },

  // ── River Mesh ────────────────────────────────────────────────────────────
  'river-mesh': {
    type: 'river-mesh',
    label: 'River',
    icon: '🌊',
    category: 'mesh',
    properties: {
      opacity: {
        kind: 'number',
        label: 'Opacity',
        default: 1,
        min: 0,
        max: 1,
        step: 0.05,
      },
      color: { kind: 'color', label: 'Color', default: '#1e78c8' },
      extruded: {
        kind: 'boolean',
        label: 'Extruded',
        default: true,
      },
      elevation: {
        kind: 'number',
        label: 'Elevation',
        default: 0.3,
        min: 0,
        max: 10,
        step: 0.1,
      },
      ambient: {
        kind: 'number',
        label: 'Ambient',
        default: 0.3,
        min: 0,
        max: 1,
        step: 0.05,
      },
      diffuse: {
        kind: 'number',
        label: 'Diffuse',
        default: 0.7,
        min: 0,
        max: 1,
        step: 0.05,
      },
      shininess: {
        kind: 'number',
        label: 'Shininess',
        default: 0,
        min: 0,
        max: 1,
        step: 0.05,
      },
      wireframe: {
        kind: 'boolean',
        label: 'Wireframe',
        default: false,
      },
    },
    toDeckGlLayers(node, ctx) {
      const data = ctx.geoJsonData?.river as any;
      if (!data) return [];
      const opacity = (node.values.opacity as number) ?? 1;
      const color = hexToRgb((node.values.color as string) ?? '#1e78c8');
      const extruded = (node.values.extruded as boolean) ?? true;
      const elevation = (node.values.elevation as number) ?? 0.3;
      const ambient = (node.values.ambient as number) ?? 0.3;
      const diffuse = (node.values.diffuse as number) ?? 0.7;
      const shininess = (node.values.shininess as number) ?? 0;
      const wireframe = (node.values.wireframe as boolean) ?? false;
      const fillColor: [number, number, number, number] = [
        color[0],
        color[1],
        color[2],
        Math.round(255 * opacity * 0.7),
      ];
      return [
        new GeoJsonLayer({
          id: `river-${node.id}`,
          data,
          filled: true,
          extruded,
          shadowEnabled: false,
          getElevation: elevation,
          getFillColor: fillColor,
          wireframe,
          getLineColor: () => fillColor,
          getLineWidth: 1,
          lineWidthUnits: 'pixels',
          material: { ambient, diffuse, shininess },
          updateTriggers: {
            getFillColor: [opacity, color],
            getLineColor: [wireframe, opacity, color],
            getElevation: [elevation],
          },
        }),
      ];
    },
  },

  // ── Sea Mesh ──────────────────────────────────────────────────────────────
  'sea-mesh': {
    type: 'sea-mesh',
    label: 'Sea',
    icon: '🌊',
    category: 'mesh',
    properties: {
      opacity: {
        kind: 'number',
        label: 'Opacity',
        default: 1,
        min: 0,
        max: 1,
        step: 0.05,
      },
      color: { kind: 'color', label: 'Color', default: '#1a6ea0' },
      extruded: {
        kind: 'boolean',
        label: 'Extruded',
        default: true,
      },
      elevation: {
        kind: 'number',
        label: 'Elevation',
        default: 0.3,
        min: 0,
        max: 10,
        step: 0.1,
      },
      ambient: {
        kind: 'number',
        label: 'Ambient',
        default: 0.3,
        min: 0,
        max: 1,
        step: 0.05,
      },
      diffuse: {
        kind: 'number',
        label: 'Diffuse',
        default: 0.7,
        min: 0,
        max: 1,
        step: 0.05,
      },
      shininess: {
        kind: 'number',
        label: 'Shininess',
        default: 0,
        min: 0,
        max: 1,
        step: 0.05,
      },
      wireframe: {
        kind: 'boolean',
        label: 'Wireframe',
        default: false,
      },
    },
    toDeckGlLayers(node, ctx) {
      const data = ctx.geoJsonData?.seaPolygon as any;
      if (!data) return [];
      const opacity = (node.values.opacity as number) ?? 1;
      const color = hexToRgb((node.values.color as string) ?? '#1a6ea0');
      const extruded = (node.values.extruded as boolean) ?? true;
      const elevation = (node.values.elevation as number) ?? 0.3;
      const ambient = (node.values.ambient as number) ?? 0.3;
      const diffuse = (node.values.diffuse as number) ?? 0.7;
      const shininess = (node.values.shininess as number) ?? 0;
      const wireframe = (node.values.wireframe as boolean) ?? false;
      const fillColor: [number, number, number, number] = [
        color[0],
        color[1],
        color[2],
        Math.round(255 * opacity * 0.7),
      ];
      return [
        new GeoJsonLayer({
          id: `sea-${node.id}`,
          data,
          filled: true,
          extruded,
          shadowEnabled: false,
          getElevation: elevation,
          getFillColor: fillColor,
          wireframe,
          getLineColor: () => fillColor,
          getLineWidth: 1,
          lineWidthUnits: 'pixels',
          material: { ambient, diffuse, shininess },
          updateTriggers: {
            getFillColor: [opacity, color],
            getLineColor: [wireframe, opacity, color],
            getElevation: [elevation],
          },
        }),
      ];
    },
  },

  // ── Terrain ───────────────────────────────────────────────────────────────
  terrain: {
    type: 'terrain',
    label: 'Terrain',
    icon: '⛰️',
    category: 'environment',
    properties: {
      enabled: { kind: 'boolean', label: 'Enabled', default: false },
      exaggeration: {
        kind: 'number',
        label: 'Exaggeration',
        default: 1.0,
        min: 0.5,
        max: 2,
        step: 0.1,
      },
    },
    toMapboxEffects(node, _ctx) {
      return [
        {
          type: 'terrain',
          enabled: (node.values as { enabled: boolean }).enabled,
          exaggeration: (node.values as { exaggeration: number }).exaggeration,
        },
      ];
    },
  },

  // ── Fog ───────────────────────────────────────────────────────────────────
  fog: {
    type: 'fog',
    label: 'Fog',
    icon: '🌫️',
    category: 'environment',
    properties: {
      enabled: { kind: 'boolean', label: 'Enabled', default: true },
      color: { kind: 'color', label: 'Color', default: '#f0ece0' }, // Warm tint for mid-morning
      density: {
        kind: 'number',
        label: 'Density',
        default: 0.0002,
        min: 0,
        max: 0.01,
        step: 0.0001,
      },
      near: {
        kind: 'number',
        label: 'Near',
        default: 50,
        min: 0,
        max: 500,
        step: 10,
      },
      far: {
        kind: 'number',
        label: 'Far',
        default: 800,
        min: 100,
        max: 2000,
        step: 10,
      },
    },
    toMapboxEffects(node, _ctx) {
      const vals = node.values as {
        enabled: boolean;
        color: string;
        density: number;
        near: number;
        far: number;
      };
      return [
        {
          type: 'fog',
          enabled: vals.enabled,
          color: vals.color,
          range: [vals.near, vals.far],
          density: vals.density,
        },
      ];
    },
  },

  // ── Shadow Settings ───────────────────────────────────────────────────────
  'shadow-settings': {
    type: 'shadow-settings',
    label: 'Shadows',
    icon: '🔲',
    category: 'light',
    properties: {
      // ── General ────────────────────────────────────────────────────────────
      enabled: {
        kind: 'boolean',
        label: 'Enable Shadows',
        default: true,
      },
      color: {
        kind: 'color',
        label: 'Shadow Color',
        default: '#000000',
      },
      opacity: {
        kind: 'number',
        label: 'Opacity',
        default: 0.5,
        min: 0,
        max: 1,
        step: 0.05,
      },
      // ── Frustum / Render Distance ──────────────────────────────────────────
      maxBuildingHeight: {
        kind: 'number',
        label: 'Max Building Height (m)',
        default: 500,
        min: 50,
        max: 2000,
        step: 50,
      },
      // ── Shadow Map ────────────────────────────────────────────────────────
      mapSize: {
        kind: 'select',
        label: 'Shadow Map Resolution',
        default: '2048',
        options: ['512', '1024', '2048', '4096', '8192'] as const,
      },
      // ── Depth Bias ────────────────────────────────────────────────────────
      bias: {
        kind: 'number',
        label: 'Depth Bias',
        default: 0.005,
        min: 0.0001,
        max: 0.05,
        step: 0.0005,
      },
      // ── Softness (PCF radius) ──────────────────────────────────────────────
      pcfRadius: {
        kind: 'number',
        label: 'PCF Radius (softness)',
        default: 3,
        min: 1,
        max: 16,
        step: 1,
      },
      // ── Light size (PCSS penumbra) ─────────────────────────────────────────
      lightSize: {
        kind: 'number',
        label: 'Light Size (penumbra)',
        default: 8.0,
        min: 0.5,
        max: 40,
        step: 0.5,
      },
      // ── Sun angle cutoff ──────────────────────────────────────────────────
      minSunElevation: {
        kind: 'number',
        label: 'Min Sun Elevation (°)',
        default: 3,
        min: 0,
        max: 30,
        step: 1,
      },
    },
  },

  // ── Custom GeoJSON Layer ──────────────────────────────────────────────────
  'custom-geojson': {
    type: 'custom-geojson',
    label: 'Custom GeoJSON',
    icon: '🗺️',
    category: 'custom',
    properties: {
      url: { kind: 'text', label: 'GeoJSON URL', default: '' },
      fillColor: { kind: 'color', label: 'Fill', default: '#ff6600' },
      fillOpacity: {
        kind: 'number',
        label: 'Fill Opacity',
        default: 0.5,
        min: 0,
        max: 1,
        step: 0.05,
      },
      lineColor: { kind: 'color', label: 'Stroke', default: '#ff6600' },
      lineWidth: {
        kind: 'number',
        label: 'Stroke Width',
        default: 2,
        min: 0,
        max: 20,
        step: 1,
      },
      extruded: { kind: 'boolean', label: 'Extruded', default: false },
      height: {
        kind: 'number',
        label: 'Height',
        default: 10,
        min: 0,
        max: 200,
        step: 1,
      },
    },
    toDeckGlLayers(node, _ctx) {
      const vals = node.values as {
        url: string;
        fillColor: string;
        fillOpacity: number;
        lineColor: string;
        lineWidth: number;
        extruded: boolean;
        height: number;
      };
      if (!vals.url) return [];
      return [
        new GeoJsonLayer({
          id: `custom-${node.id}`,
          data: vals.url,
          filled: true,
          extruded: vals.extruded,
          getFillColor: [...hexToRgb(vals.fillColor), Math.round(vals.fillOpacity * 255)] as [
            number,
            number,
            number,
            number,
          ],
          getLineColor: hexToRgb(vals.lineColor),
          getLineWidth: vals.lineWidth,
          getElevation: vals.height,
        }),
      ];
    },
  },

  // ── Vignette ──────────────────────────────────────────────────────────────
  vignette: {
    type: 'vignette',
    label: 'Vignette',
    icon: '🎨',
    category: 'effect',
    properties: {
      intensity: {
        kind: 'number',
        label: 'Intensity',
        default: 0.2, // Research: 0.2 day, 0.6 night
        min: 0,
        max: 1,
        step: 0.05,
      },
      offset: {
        kind: 'number',
        label: 'Offset',
        default: 0.3,
        min: 0,
        max: 1,
        step: 0.05,
      },
    },
    toCssEffects(node) {
      const intensity = node.values.intensity as number;
      const offset = node.values.offset as number;
      const centerPct = offset * 50;
      const edgePct = Math.min(centerPct + 50, 100);
      return [
        {
          key: 'vignette',
          style: {
            position: 'absolute' as const,
            inset: 0,
            pointerEvents: 'none' as const,
            zIndex: 10,
            background: `radial-gradient(ellipse at center, transparent ${centerPct}%, rgba(0,0,0,${intensity}) ${edgePct}%)`,
          },
        },
      ];
    },
  },

  // ── Tone Mapping ──────────────────────────────────────────────────────────
  'tone-mapping': {
    type: 'tone-mapping',
    label: 'Tone Mapping',
    icon: '🎨',
    category: 'effect',
    properties: {
      exposure: {
        kind: 'number',
        label: 'Exposure',
        default: 1.2, // Un toque más brillante (research: ACES middleGrey 0.6)
        min: 0.1,
        max: 3,
        step: 0.1,
      },
      contrast: {
        kind: 'number',
        label: 'Contrast',
        default: 1.0,
        min: 0,
        max: 3,
        step: 0.05,
      },
      saturation: {
        kind: 'number',
        label: 'Saturation',
        default: 1.0,
        min: 0,
        max: 3,
        step: 0.05,
      },
    },
    toCssEffects(node) {
      const exposure = node.values.exposure as number;
      const contrast = node.values.contrast as number;
      const saturation = node.values.saturation as number;
      return [
        {
          key: 'tone-mapping',
          style: {
            position: 'absolute' as const,
            inset: 0,
            pointerEvents: 'none' as const,
            zIndex: 11,
            filter: `brightness(${exposure}) contrast(${contrast}) saturate(${saturation})`,
          },
        },
      ];
    },
  },

  // ── Camera ────────────────────────────────────────────────────────────────
  camera: {
    type: 'camera',
    label: 'Camera',
    icon: '📷',
    category: 'camera',
    properties: {
      lat: { kind: 'number', label: 'Latitude', default: 39.47, min: -90, max: 90, step: 0.01 },
      lon: { kind: 'number', label: 'Longitude', default: -0.38, min: -180, max: 180, step: 0.01 },
      zoom: { kind: 'number', label: 'Zoom', default: 14, min: 0, max: 22, step: 0.1 },
      pitch: { kind: 'number', label: 'Pitch', default: 45, min: 0, max: 85, step: 1 },
      bearing: { kind: 'number', label: 'Bearing', default: 0, min: -180, max: 180, step: 1 },
    },
  },

  // ── Time Controls (Calendar / Day-Night Cycle) ───────────────────────────
  'time-controls': {
    type: 'time-controls',
    label: 'Time Controls',
    icon: '🕐',
    category: 'effect',
    properties: {
      timeSpeed: { kind: 'number', label: 'Time Speed', default: 1, min: 0, max: 120, step: 1 },
      simulationDate: { kind: 'text', label: 'Simulation Date', default: '' },
    },
  },

  // ── Map Style ─────────────────────────────────────────────────────────────
  'map-style': {
    type: 'map-style',
    label: 'Map Style',
    icon: '🗺️',
    category: 'effect',
    properties: {
      style: {
        kind: 'select',
        label: 'Style',
        default: 'game',
        options: [
          'openfree',
          'mapbox_standard',
          'mapbox_street',
          'mapbox_dark',
          'mapbox_satellite',
          'cool_custom',
          'clean_standard',
          'game',
        ] as const,
      },
    },
  },
};

// ============================================================================
// Helpers
// ============================================================================

export function getSchema(type: string): SceneElementSchema | undefined {
  return SCENE_ELEMENT_SCHEMAS[type];
}

export function getDefaultValues(schemaType: string): Record<string, unknown> {
  const schema = SCENE_ELEMENT_SCHEMAS[schemaType];
  if (!schema) return {};
  const values: Record<string, unknown> = {};
  for (const [key, prop] of Object.entries(schema.properties)) {
    values[key] = prop.default;
  }
  return values;
}

export function getAllSchemaTypes(): string[] {
  return Object.keys(SCENE_ELEMENT_SCHEMAS);
}

export function getSchemasByCategory(
  category: SceneElementSchema['category'],
): SceneElementSchema[] {
  return Object.values(SCENE_ELEMENT_SCHEMAS).filter(s => s.category === category);
}
