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
import { DataFilterExtension } from '@deck.gl/extensions';
import type { Layer } from '@deck.gl/core';
import type { SceneContext, SceneNode, CssEffect } from './types';
import { hexToRgb, hexToRgbNorm, complementaryColor } from '../../Shared/Utils/colorUtils';
import { SunCalculationService } from '../../Application/UseCases/SunCalculationService';
import {
  polygonToExtrudeGeometry,
  polygonToShapeGeometry,
  lineStringToBufferGeometry,
} from './GeoJsonToThree';
import * as THREE from 'three';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { useCitiesUIStore } from '../../Infrastructure/Stores/citiesUIStore';
import { ScannerBuildingExtension } from '../Effects/scannerBuildingExtension';
import { computeBuildingFlyTarget } from '../../Shared/Utils/computeBuildingFlyTarget';
import type {
  BuildingFiltersState,
  NumericFilterValue,
  CategoricalFilterValue,
  TextFilterValue,
} from '../../Infrastructure/Adapters/applyBuildingFilters';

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
  /** Convert scene node to three.js Object3D array (parallel to toDeckGlLayers) */
  toThreeJsObjects?(node: SceneNode, ctx: SceneContext): import('three').Object3D[];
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
        ctx.sunElevation !== undefined ? 1 : Math.max(0.2, Math.min(1, (0 + 5) / 10)); // static fallback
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
    toThreeJsObjects(node, _ctx) {
      const color = (node.values.color as string) ?? '#ffffff';
      // Light handled by ThreeRenderer JSX
      const light = new THREE.AmbientLight(color, 0);
      light.userData.fromSchema = true;
      light.userData.jsxLight = true;
      return [light];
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
        default: true,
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
        ctx.sunElevation !== undefined ? 1 : Math.max(0, Math.min(1, (0 + 5) / 10)); // static fallback
      const adjustedIntensity = (node.values.intensity as number) * nightFactor;

      return [
        new DirectionalLight({
          color,
          intensity: adjustedIntensity,
          direction,
          // NOTE: _shadow is intentionally NOT set — the custom
          // ShadowMapEffect handles shadow rendering with a better
          // frustum calculation (_buildLightVP samples the whole scene).
          // The built-in _shadow:true produces a frustum too small for
          // the cities scene (shadows only visible with low camera).
          // _shadow intentionally omitted — handled by custom ShadowMapEffect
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
        mapSize: 1024,
        intensity: 0.6,
      };
    },
    toThreeJsObjects(node, _ctx) {
      const color = (node.values.color as string) ?? '#ffee88';
      // Light handled by ThreeRenderer JSX
      const light = new THREE.DirectionalLight(color, 0);
      light.userData.fromSchema = true;
      light.userData.jsxLight = true;
      return [light];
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
    toThreeJsObjects(node, _ctx) {
      const color = (node.values.color as string) ?? '#ffffff';
      const intensity = (node.values.intensity as number) ?? 1.0;
      const px = (node.values.positionX as number) ?? 0;
      const py = (node.values.positionY as number) ?? 0;
      const pz = (node.values.positionZ as number) ?? 50;
      const light = new THREE.PointLight(color, intensity, 500, 1);
      light.position.set(px, py, pz);
      light.userData.fromSchema = true;
      return [light];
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
    // NOTE: toThreeJsObjects intentionally omitted — camera-light doesn't
    // follow the Three.js camera correctly. It was removed from the R3F
    // pipeline. Theatre reintegration may add it back with proper camera tracking.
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
    toThreeJsObjects(node, ctx) {
      const color = (node.values.color as string) ?? '#ffee88';
      const intensity = (node.values.intensity as number) ?? 1.0;
      const dist = 500;
      const light = new THREE.DirectionalLight(color, intensity);
      // Position the light using the dynamic sun direction from the
      // day/night cycle (computed from city coordinates + time of day
      // via SunCalculationService). Falls back to a default position
      // when the direction is not available.
      if (ctx.getSunDirection) {
        const [ex, ey, ez] = ctx.getSunDirection();
        light.position.set(ex * dist, ey * dist, ez * dist);
      } else {
        light.position.set(500, 300, -300); // fallback
      }
      // Dim the light when the sun is below the horizon
      const elev = ctx.sunElevation;
      if (elev !== undefined && elev < 0) {
        light.intensity = 0;
      }
      light.castShadow = (node.values.castShadow as boolean) ?? false;
      light.userData.fromSchema = true;
      light.userData.sunLight = true;
      return [light];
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
      unselectedOpacity: {
        kind: 'number',
        label: 'Unselected Opacity',
        default: 0.15,
        min: 0,
        max: 1,
        step: 0.05,
      },
      scannerEnabled: { kind: 'boolean', label: 'Scanner', default: false },
      dotDensity: {
        kind: 'number',
        label: 'Dot Density',
        default: 12,
        min: 2,
        max: 24,
        step: 1,
      },
      dotColor: { kind: 'color', label: 'Dot Color', default: '#436e84' },
      dotOpacity: {
        kind: 'number',
        label: 'Dot Opacity',
        default: 0.4,
        min: 0,
        max: 1,
        step: 0.05,
      },
      scanColor: { kind: 'color', label: 'Scanner Color', default: '#00ccff' },
      scanSpeed: {
        kind: 'number',
        label: 'Scan Speed',
        default: 0.7,
        min: 0.1,
        max: 3,
        step: 0.1,
      },
      // ── Window uniforms (for procedural window shader, Fase 2) ────────────
      windowEmissiveIntensity: {
        kind: 'number',
        label: 'Window Emissive',
        default: 0,
        min: 0,
        max: 5,
        step: 0.1,
      },
      windowLitFraction: {
        kind: 'number',
        label: 'Window Lit Fraction',
        default: 0.5,
        min: 0,
        max: 1,
        step: 0.05,
      },
      windowReflectionIntensity: {
        kind: 'number',
        label: 'Window Reflections',
        default: 0.6,
        min: 0,
        max: 2,
        step: 0.05,
      },
      windowGridScale: {
        kind: 'number',
        label: 'Window Grid Scale',
        default: 40,
        min: 10,
        max: 80,
        step: 5,
      },
      windowEmissiveColor: { kind: 'color', label: 'Window Color', default: '#ffcc88' },
    },
    toDeckGlLayers(node, ctx) {
      const geoJson = ctx.geoJsonData?.buildings;
      if (!geoJson) return [];
      const features = geoJson?.features ?? [];
      const opacity = (node.values.opacity as number) ?? 1;
      const tint = hexToRgb((node.values.color as string) ?? '#888899');
      const wireframe = (node.values.wireframe as boolean) ?? false;
      const wfColor = hexToRgb((node.values.wireframeColor as string) ?? '#4a4a55');
      const ambient = (node.values.ambient as number) ?? 0.3;
      const diffuse = (node.values.diffuse as number) ?? 0.7;
      const shininess = (node.values.shininess as number) ?? 0;
      const unselectedOpacity = (node.values.unselectedOpacity as number) ?? 0.15;
      const selectedId = ctx.selectedBuildingId as string | null | undefined;
      const hoveredId = ctx.hoveredBuildingId as string | null | undefined;

      // Compute complementary color from sun for hover highlight
      const sunHex =
        ctx.sunElevation !== undefined
          ? SunCalculationService.getSunColor(ctx.sunElevation)
          : '#fff8e0';
      const hoverLineColor = [...complementaryColor(sunHex), 255] as [
        number,
        number,
        number,
        number,
      ];

      const scannerEnabled = (node.values.scannerEnabled as boolean) ?? false;
      const effectiveScannerEnabled = !!(scannerEnabled || ctx.scannerActive);

      // ── GPU filtering via DataFilterExtension ─────────────────────────────
      // getFilterValue is called once per feature when buildingFilters changes
      // (controlled by updateTriggers). During slider drag the draft lives in
      // citiesUIStore — buildingFilters is only updated on drag end, so the
      // layer never rebuilds while the user is dragging.
      //
      // GeoJSON properties are flat (attributes.residents → residents),
      // so flatKey strips the dot-path prefix.
      const flatKey = (key: string) => key.split('.').pop()!;

      const filters = useCitiesUIStore.getState().buildingFilters;
      const hasActiveFilter = filters && Object.values(filters).some(f => f.enabled);

      // Always include the extension — never create it conditionally.
      // Conditional creation reinitializes the attribute buffer with the default
      // value of 0, hiding all buildings until the accessor runs.
      // With filterEnabled:false, the extension bypasses getFilterValue entirely
      // and shows all features, so there is no cost when no filters are active.
      const dataFilterExt = new DataFilterExtension({ filterSize: 1 });
      const filterProps = {
        extensions: [dataFilterExt],
        filterEnabled: hasActiveFilter ?? false,
        filterRange: [1, 1] as [number, number],
        getFilterValue: (f: any) => {
          if (!filters || !hasActiveFilter) return 1;
          const props = f.properties ?? {};
          for (const [key, filter] of Object.entries(filters as BuildingFiltersState)) {
            if (!filter.enabled) continue;
            if ('values' in filter) {
              const cf = filter as CategoricalFilterValue;
              if (cf.values.length === 0) continue;
              if (!cf.values.includes(String(props[flatKey(key)] ?? ''))) return 0;
            } else if ('min' in filter) {
              const nf = filter as NumericFilterValue;
              const v = Number(props[flatKey(key)] ?? NaN);
              if (isNaN(v) || v < nf.min || v > nf.max) return 0;
            } else if ('value' in filter) {
              const tf = filter as TextFilterValue;
              if (!tf.value) continue;
              const str = String(props[flatKey(key)] ?? '').toLowerCase();
              if (key.endsWith('ipAddress')) {
                if (!str.startsWith(tf.value)) return 0;
              } else {
                if (!str.includes(tf.value.toLowerCase())) return 0;
              }
            }
          }
          return 1;
        },
        updateTriggers: {
          getFilterValue: [filters],
          filterEnabled: [hasActiveFilter],
        },
      };

      const commonProps = {
        id: `buildings-${node.id}-${effectiveScannerEnabled ? 'scan' : 'lit'}`,
        data: features,
        extruded: true,
        wireframe: effectiveScannerEnabled ? false : wireframe,
        pickable: true,
        onClick: (info: any) => {
          const buildingId = info.object?.properties?.buildingId;
          if (!buildingId) return;
          const store = useCitiesStore.getState();
          const uiStore = useCitiesUIStore.getState();
          const isDeselecting = uiStore.selectedBuildingId === buildingId;
          uiStore.setSelectedBuildingId(isDeselecting ? null : buildingId);
          if (!isDeselecting) {
            const coords = info.object?.geometry?.coordinates?.[0] as
              | [number, number][]
              | undefined;
            if (coords && coords.length > 0) {
              const height = (info.object?.properties?.height as number) ?? 20;
              store.setFlyToTarget(
                computeBuildingFlyTarget(coords, height, { bearing: store.camBearing }),
              );
            }
          }
        },
        onHover: (info: any) => {
          useCitiesUIStore
            .getState()
            .setHoveredBuildingId(info.object?.properties?.buildingId ?? null);
          const canvas = document.querySelector('.mapboxgl-canvas') as HTMLCanvasElement | null;
          if (canvas) canvas.style.cursor = info.object ? 'pointer' : '';
        },
        getPolygon: (f: any) => f.geometry.coordinates[0] as [number, number][],
        getElevation: (f: any) => f.properties.height,
        getFillColor: (f: any) => {
          const isUnselected = selectedId != null && f.properties?.buildingId !== selectedId;
          const effectiveOpacity = isUnselected ? opacity * unselectedOpacity : opacity;
          return [tint[0], tint[1], tint[2], Math.round(255 * effectiveOpacity)] as [
            number,
            number,
            number,
            number,
          ];
        },
        getLineColor: (f: any) => {
          const isHovered = hoveredId != null && f.properties?.buildingId === hoveredId;
          if (isHovered) return hoverLineColor;
          const isUnselected = selectedId != null && f.properties?.buildingId !== selectedId;
          const effectiveOpacity = isUnselected ? opacity * unselectedOpacity : opacity;
          if (!effectiveScannerEnabled && wireframe) {
            return [wfColor[0], wfColor[1], wfColor[2], 255] as [number, number, number, number];
          }
          return [tint[0], tint[1], tint[2], Math.round(255 * effectiveOpacity)] as [
            number,
            number,
            number,
            number,
          ];
        },
        getLineWidth: (f: any) => {
          if (hoveredId != null && f.properties?.buildingId === hoveredId) return 3;
          return 2;
        },
        lineWidthUnits: 'pixels' as const,
        updateTriggers: {
          getFillColor: [opacity, tint, selectedId, unselectedOpacity],
          getLineColor: [
            effectiveScannerEnabled,
            wireframe,
            opacity,
            tint,
            selectedId,
            unselectedOpacity,
            hoveredId,
            hoverLineColor,
          ],
          getLineWidth: [hoveredId],
          shadowEnabled: [ctx.shadowsEnabled],
        },
      };

      const dotDensity = (node.values.dotDensity as number) ?? 12;
      const dotColor = hexToRgbNorm((node.values.dotColor as string) ?? '#436e84');
      const dotOpacity = (node.values.dotOpacity as number) ?? 0.4;
      const scanColor = hexToRgbNorm((node.values.scanColor as string) ?? '#00ccff');
      const scanSpeed = (node.values.scanSpeed as number) ?? 0.7;

      const scannerProps = {
        dotDensity,
        dotColor,
        dotOpacity,
        scanColor,
        scanSpeed,
        enabled: true,
      };

      // ── Per-building scanner: activated by clicking a building ────────────
      const selectedFeature = selectedId
        ? (features.find((f: any) => f.properties?.buildingId === selectedId) ?? null)
        : null;

      const selectedScannerLayer = selectedFeature
        ? new SolidPolygonLayer({
            ...commonProps,
            id: `buildings-${node.id}-scan-selected`,
            data: [selectedFeature],
            shadowEnabled: false,
            material: { ambient: 1, diffuse: 0, shininess: 0 },
            scanRangeMax: (selectedFeature.properties?.height ?? 20) * 1.1,
            ...scannerProps,
            extensions: [new ScannerBuildingExtension()],
            updateTriggers: {
              ...commonProps.updateTriggers,
              extensions: [
                selectedId,
                dotDensity,
                dotColor,
                dotOpacity,
                scanColor,
                scanSpeed,
                selectedFeature.properties?.height,
              ],
            },
          })
        : null;

      // ── Whole-city scanner: activated manually via Theatre toggle ─────────
      // Both layers (lit + scan) are always created with stable IDs so deck.gl
      // never destroys/recreates the layer instance when scanner toggles — only
      // the `visible` prop changes, avoiding the transparent-buildings glitch.
      const scanVisible = effectiveScannerEnabled;
      const litVisible = !effectiveScannerEnabled;

      const scanRangeMax = (() => {
        let tallest = 0;
        for (const f of features as any[]) {
          tallest = Math.max(tallest, f.properties?.height ?? 0);
        }
        return tallest > 0 ? tallest * 1.1 : 80;
      })();

      const cityLayer = new SolidPolygonLayer({
        ...commonProps,
        id: `buildings-${node.id}-scan`,
        visible: scanVisible,
        ...filterProps,
        shadowEnabled: false,
        material: { ambient: 1, diffuse: 0, shininess: 0 },
        scanRangeMax,
        ...scannerProps,
        extensions: [...(filterProps.extensions ?? []), new ScannerBuildingExtension()],
        updateTriggers: {
          ...commonProps.updateTriggers,
          ...filterProps.updateTriggers,
          extensions: [dotDensity, dotColor, dotOpacity, scanColor, scanSpeed, scanRangeMax],
        },
      });

      const baseLayer = new SolidPolygonLayer({
        ...commonProps,
        id: `buildings-${node.id}-lit`,
        visible: litVisible,
        ...filterProps,
        shadowEnabled: ctx.shadowsEnabled ?? true,
        material: { ambient, diffuse, shininess },
        updateTriggers: {
          ...commonProps.updateTriggers,
          ...filterProps.updateTriggers,
        },
      });

      const layers: SolidPolygonLayer[] = [cityLayer, baseLayer];
      if (selectedScannerLayer) layers.push(selectedScannerLayer);
      return layers;
    },
    toThreeJsObjects(node, ctx) {
      const geoJson = ctx.geoJsonData?.buildings;
      if (!geoJson?.features) return [];
      const color = (node.values.color as string) ?? '#888899';
      const opacity = (node.values.opacity as number) ?? 1;
      const objects: import('three').Object3D[] = [];

      for (const feature of geoJson.features) {
        const props = feature.properties ?? {};
        const height = (props.height as number) ?? 10;
        const coords = (feature.geometry as any)?.coordinates;
        if (!coords) continue;

        const material = new THREE.MeshStandardMaterial({
          color: props.color ?? color,
          transparent: opacity < 1,
          opacity,
          roughness: 0.6,
          metalness: 0.1,
        });

        const buildingId = props.id ?? props.buildingId ?? feature.id ?? '';
        if (feature.geometry.type === 'Polygon') {
          const geo = polygonToExtrudeGeometry(coords, height);
          const mesh = new THREE.Mesh(geo, material);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.buildingId = buildingId;
          objects.push(mesh);
        } else if (feature.geometry.type === 'MultiPolygon') {
          for (const polyCoords of coords) {
            const geo = polygonToExtrudeGeometry(polyCoords, height);
            const mesh = new THREE.Mesh(geo, material);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData.buildingId = buildingId;
            objects.push(mesh);
          }
        }
      }
      return objects;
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
      const data = ctx.geoJsonData?.roads;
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
          shadowEnabled: false,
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
    toThreeJsObjects(node, ctx) {
      const data = ctx.geoJsonData?.roads;
      if (!data?.features) return [];
      const color = (node.values.color as string) ?? '#aaaaaa';
      const opacity = (node.values.opacity as number) ?? 1;
      const objects: import('three').Object3D[] = [];

      for (const feature of data.features) {
        const coords = (feature.geometry as any)?.coordinates;
        if (!coords) continue;

        if (feature.geometry.type === 'LineString') {
          const geo = lineStringToBufferGeometry(coords);
          const mat = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
          objects.push(new THREE.Line(geo, mat));
        } else if (feature.geometry.type === 'MultiLineString') {
          for (const line of coords) {
            const geo = lineStringToBufferGeometry(line);
            const mat = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
            objects.push(new THREE.Line(geo, mat));
          }
        }
      }
      return objects;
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
      const data = ctx.geoJsonData?.parks;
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
    toThreeJsObjects(node, ctx) {
      const data = ctx.geoJsonData?.parks;
      if (!data?.features) return [];
      const color = (node.values.color as string) ?? '#50a050';
      const opacity = (node.values.opacity as number) ?? 1;
      const elevation = (node.values.elevation as number) ?? 0.3;
      const objects: import('three').Object3D[] = [];

      for (const feature of data.features) {
        const coords = (feature.geometry as any)?.coordinates;
        if (!coords) continue;

        const mat = new THREE.MeshStandardMaterial({
          color,
          transparent: opacity < 1,
          opacity: opacity * 0.6,
          roughness: 0.8,
          side: THREE.DoubleSide,
        });

        if (feature.geometry.type === 'Polygon') {
          const geo = polygonToShapeGeometry(coords);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.y = elevation;
          mesh.receiveShadow = true;
          objects.push(mesh);
        } else if (feature.geometry.type === 'MultiPolygon') {
          for (const polyCoords of coords) {
            const geo = polygonToShapeGeometry(polyCoords);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = elevation;
            mesh.receiveShadow = true;
            objects.push(mesh);
          }
        }
      }
      return objects;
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
      const data = ctx.geoJsonData?.river;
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
    toThreeJsObjects(node, ctx) {
      const data = ctx.geoJsonData?.river;
      if (!data?.features) return [];
      const color = (node.values.color as string) ?? '#1e78c8';
      const opacity = (node.values.opacity as number) ?? 1;
      const elevation = (node.values.elevation as number) ?? 0.3;
      const objects: import('three').Object3D[] = [];

      for (const feature of data.features) {
        const coords = (feature.geometry as any)?.coordinates;
        if (!coords) continue;

        const mat = new THREE.MeshStandardMaterial({
          color,
          transparent: opacity < 1,
          opacity: opacity * 0.7,
          roughness: 0.3,
          metalness: 0.2,
          side: THREE.DoubleSide,
        });

        if (feature.geometry.type === 'Polygon') {
          const geo = polygonToShapeGeometry(coords);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.y = elevation;
          mesh.receiveShadow = true;
          objects.push(mesh);
        } else if (feature.geometry.type === 'MultiPolygon') {
          for (const polyCoords of coords) {
            const geo = polygonToShapeGeometry(polyCoords);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = elevation;
            mesh.receiveShadow = true;
            objects.push(mesh);
          }
        }
      }
      return objects;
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
      const data = ctx.geoJsonData?.seaPolygon;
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
    toThreeJsObjects(node, ctx) {
      const data = ctx.geoJsonData?.seaPolygon;
      if (!data?.features) return [];
      const color = (node.values.color as string) ?? '#1a6ea0';
      const opacity = (node.values.opacity as number) ?? 1;
      const elevation = (node.values.elevation as number) ?? 0.3;
      const objects: import('three').Object3D[] = [];

      for (const feature of data.features) {
        const coords = (feature.geometry as any)?.coordinates;
        if (!coords) continue;

        const mat = new THREE.MeshStandardMaterial({
          color,
          transparent: opacity < 1,
          opacity: opacity * 0.7,
          roughness: 0.2,
          metalness: 0.3,
          side: THREE.DoubleSide,
        });

        if (feature.geometry.type === 'Polygon') {
          const geo = polygonToShapeGeometry(coords);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.y = elevation;
          mesh.receiveShadow = true;
          objects.push(mesh);
        } else if (feature.geometry.type === 'MultiPolygon') {
          for (const polyCoords of coords) {
            const geo = polygonToShapeGeometry(polyCoords);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = elevation;
            mesh.receiveShadow = true;
            objects.push(mesh);
          }
        }
      }
      return objects;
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
        default: 6,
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
          shadowEnabled: false,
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
    /**
     * Three.js conversion for custom-geojson uses pre-fetched GeoJSON data.
     * The data can come from:
    /**
     * Convert custom GeoJSON features to THREE.js objects for the Three.js view.
     *
     * NOTE: Disabled for the Three.js pipeline — custom GeoJSON layers are
     * only rendered in the deck.gl view. The Three.js view uses pre-generated
     * city geometry from convertToThreeScene.
     */
    toThreeJsObjects(_node, _ctx) {
      return [];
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

  // ── Spot Light ────────────────────────────────────────────────────────────
  'spot-light': {
    type: 'spot-light',
    label: 'Spot Light',
    icon: '🔦',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffffff' },
      intensity: { kind: 'number', label: 'Intensity', default: 1.0, min: 0, max: 10, step: 0.1 },
      distance: { kind: 'number', label: 'Distance', default: 200, min: 0, max: 2000, step: 10 },
      angle: { kind: 'number', label: 'Angle (°)', default: 30, min: 0, max: 90, step: 1 },
      penumbra: { kind: 'number', label: 'Penumbra', default: 0.1, min: 0, max: 1, step: 0.01 },
      decay: { kind: 'number', label: 'Decay', default: 1, min: 0, max: 5, step: 0.1 },
      positionX: { kind: 'number', label: 'Pos X', default: 0, min: -500, max: 500, step: 1 },
      positionY: { kind: 'number', label: 'Pos Y', default: 0, min: -500, max: 500, step: 1 },
      positionZ: { kind: 'number', label: 'Pos Z', default: 100, min: 0, max: 500, step: 1 },
      castShadow: { kind: 'boolean', label: 'Cast Shadow', default: false },
    },
    toThreeJsObjects(node, _ctx) {
      const color = (node.values.color as string) ?? '#ffffff';
      const intensity = (node.values.intensity as number) ?? 1.0;
      const distance = (node.values.distance as number) ?? 200;
      const angle = ((node.values.angle as number) ?? 30) * (Math.PI / 180);
      const penumbra = (node.values.penumbra as number) ?? 0.1;
      const decay = (node.values.decay as number) ?? 1;
      const px = (node.values.positionX as number) ?? 0;
      const py = (node.values.positionY as number) ?? 0;
      const pz = (node.values.positionZ as number) ?? 100;
      const light = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay);
      light.position.set(px, py, pz);
      light.castShadow = (node.values.castShadow as boolean) ?? false;
      light.userData.fromSchema = true;
      return [light];
    },
  },

  // ── RectArea Light ────────────────────────────────────────────────────────
  'rect-area-light': {
    type: 'rect-area-light',
    label: 'Rect Area Light',
    icon: '💡',
    category: 'light',
    properties: {
      color: { kind: 'color', label: 'Color', default: '#ffffff' },
      intensity: { kind: 'number', label: 'Intensity', default: 1.0, min: 0, max: 20, step: 0.1 },
      width: { kind: 'number', label: 'Width', default: 10, min: 0.1, max: 200, step: 0.5 },
      height: { kind: 'number', label: 'Height', default: 10, min: 0.1, max: 200, step: 0.5 },
      positionX: { kind: 'number', label: 'Pos X', default: 0, min: -500, max: 500, step: 1 },
      positionY: { kind: 'number', label: 'Pos Y', default: 0, min: -500, max: 500, step: 1 },
      positionZ: { kind: 'number', label: 'Pos Z', default: 50, min: 0, max: 500, step: 1 },
    },
    toThreeJsObjects(node, _ctx) {
      const color = (node.values.color as string) ?? '#ffffff';
      const intensity = (node.values.intensity as number) ?? 1.0;
      const width = (node.values.width as number) ?? 10;
      const height = (node.values.height as number) ?? 10;
      const px = (node.values.positionX as number) ?? 0;
      const py = (node.values.positionY as number) ?? 0;
      const pz = (node.values.positionZ as number) ?? 50;
      const light = new THREE.RectAreaLight(color, intensity, width, height);
      light.position.set(px, py, pz);
      light.lookAt(0, 0, 0);
      light.userData.fromSchema = true;
      return [light];
    },
  },

  // ── Hemisphere Light ──────────────────────────────────────────────────────
  'hemisphere-light': {
    type: 'hemisphere-light',
    label: 'Hemisphere Light',
    icon: '🌐',
    category: 'light',
    properties: {
      skyColor: { kind: 'color', label: 'Sky Color', default: '#87ceeb' },
      groundColor: { kind: 'color', label: 'Ground Color', default: '#8b7355' },
      intensity: { kind: 'number', label: 'Intensity', default: 0.6, min: 0, max: 5, step: 0.05 },
    },
    toThreeJsObjects(node, _ctx) {
      const sky = (node.values.skyColor as string) ?? '#87ceeb';
      const ground = (node.values.groundColor as string) ?? '#8b7355';
      const intensity = (node.values.intensity as number) ?? 0.6;
      const light = new THREE.HemisphereLight(sky, ground, intensity);
      light.userData.fromSchema = true;
      return [light];
    },
  },

  // ── Primitive Mesh ────────────────────────────────────────────────────────
  'primitive-mesh': {
    type: 'primitive-mesh',
    label: 'Primitive Mesh',
    icon: '◾',
    category: 'mesh',
    properties: {
      geometry: {
        kind: 'select',
        label: 'Geometry',
        default: 'box',
        options: ['box', 'sphere', 'plane', 'cylinder', 'torus', 'cone'] as const,
      },
      color: { kind: 'color', label: 'Color', default: '#aaaaaa' },
      sizeX: { kind: 'number', label: 'Size X', default: 10, min: 0.01, max: 1000, step: 0.5 },
      sizeY: { kind: 'number', label: 'Size Y', default: 10, min: 0.01, max: 1000, step: 0.5 },
      sizeZ: { kind: 'number', label: 'Size Z', default: 10, min: 0.01, max: 1000, step: 0.5 },
      positionX: { kind: 'number', label: 'Pos X', default: 0, min: -2000, max: 2000, step: 1 },
      positionY: { kind: 'number', label: 'Pos Y', default: 0, min: -2000, max: 2000, step: 1 },
      positionZ: { kind: 'number', label: 'Pos Z', default: 0, min: -2000, max: 2000, step: 1 },
      castShadow: { kind: 'boolean', label: 'Cast Shadow', default: true },
      receiveShadow: { kind: 'boolean', label: 'Receive Shadow', default: true },
      wireframe: { kind: 'boolean', label: 'Wireframe', default: false },
    },
    toThreeJsObjects(node, _ctx) {
      const geomType = (node.values.geometry as string) ?? 'box';
      const sx = (node.values.sizeX as number) ?? 10;
      const sy = (node.values.sizeY as number) ?? 10;
      const sz = (node.values.sizeZ as number) ?? 10;
      const color = (node.values.color as string) ?? '#aaaaaa';
      const px = (node.values.positionX as number) ?? 0;
      const py = (node.values.positionY as number) ?? 0;
      const pz = (node.values.positionZ as number) ?? 0;

      let geometry: THREE.BufferGeometry;
      switch (geomType) {
        case 'sphere':
          geometry = new THREE.SphereGeometry(sx / 2, 32, 16);
          break;
        case 'plane':
          geometry = new THREE.PlaneGeometry(sx, sy);
          break;
        case 'cylinder':
          geometry = new THREE.CylinderGeometry(sx / 2, sx / 2, sy, 32);
          break;
        case 'torus':
          geometry = new THREE.TorusGeometry(sx / 2, sy / 4, 16, 64);
          break;
        case 'cone':
          geometry = new THREE.ConeGeometry(sx / 2, sy, 32);
          break;
        default:
          geometry = new THREE.BoxGeometry(sx, sy, sz);
      }

      const material = new THREE.MeshStandardMaterial({
        color,
        wireframe: (node.values.wireframe as boolean) ?? false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(px, py, pz);
      mesh.castShadow = (node.values.castShadow as boolean) ?? true;
      mesh.receiveShadow = (node.values.receiveShadow as boolean) ?? true;
      mesh.name = node.label || 'Primitive';
      mesh.userData.fromSchema = true;
      mesh.userData.schemaNodeId = node.id;
      return [mesh];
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
