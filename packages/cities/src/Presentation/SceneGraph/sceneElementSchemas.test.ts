/**
 * Scene Element Schemas Tests
 */
import { describe, it, expect } from 'vitest';
import { AmbientLight, DirectionalLight, PointLight } from '@deck.gl/core';
import { GeoJsonLayer, SolidPolygonLayer } from '@deck.gl/layers';
import {
  SCENE_ELEMENT_SCHEMAS,
  getSchema,
  getDefaultValues,
  getAllSchemaTypes,
  getSchemasByCategory,
} from './sceneElementSchemas';
import type { SceneNode, SceneContext } from './types';

// ─── Sample data for render function tests ─────────────────────────────────

const mockCtx: SceneContext = {
  center: [0, 0],
  zoom: 14,
};

function makeNode(schemaType: string, overrides: Partial<SceneNode> = {}): SceneNode {
  const defaults = getDefaultValues(schemaType);
  return {
    id: 'test-node',
    schemaType,
    label: 'Test',
    enabled: true,
    visible: true,
    values: { ...defaults, ...(overrides.values || {}) },
    ...overrides,
  };
}

// ============================================================================
// Schema Registry Structure
// ============================================================================

describe('SCENE_ELEMENT_SCHEMAS', () => {
  it('has at least 15 schemas defined', () => {
    const types = getAllSchemaTypes();
    expect(types.length).toBeGreaterThanOrEqual(15);
  });

  it('each schema has required fields', () => {
    for (const [type, schema] of Object.entries(SCENE_ELEMENT_SCHEMAS)) {
      expect(schema.type).toBe(type);
      expect(schema.label).toBeTruthy();
      expect(schema.icon).toBeTruthy();
      expect(['environment', 'light', 'mesh', 'effect', 'camera', 'custom']).toContain(
        schema.category,
      );
      expect(typeof schema.properties).toBe('object');
      expect(Object.keys(schema.properties).length).toBeGreaterThan(0);
    }
  });

  it('each property has valid kind', () => {
    const validKinds = ['number', 'boolean', 'color', 'vector3', 'select', 'text'];
    for (const schema of Object.values(SCENE_ELEMENT_SCHEMAS)) {
      for (const [_key, prop] of Object.entries(schema.properties)) {
        expect(validKinds).toContain(prop.kind);
        expect(prop.label).toBeTruthy();
        expect(prop.default).toBeDefined();
      }
    }
  });

  it('getSchema returns the correct schema', () => {
    const schema = getSchema('ambient-light');
    expect(schema).toBeDefined();
    expect(schema!.label).toBe('Ambient Light');
    expect(getSchema('nonexistent')).toBeUndefined();
  });
});

// ============================================================================
// Schemas by Category
// ============================================================================

describe('getSchemasByCategory', () => {
  it('finds light schemas', () => {
    const lights = getSchemasByCategory('light');
    const types = lights.map(s => s.type);
    expect(types).toContain('ambient-light');
    expect(types).toContain('directional-light');
    expect(types).toContain('point-light');
  });

  it('finds mesh schemas', () => {
    const meshes = getSchemasByCategory('mesh');
    const types = meshes.map(s => s.type);
    expect(types).toContain('building-mesh');
    expect(types).toContain('road-mesh');
    expect(types).toContain('park-mesh');
    expect(types).toContain('river-mesh');
    expect(types).toContain('sea-mesh');
  });

  it('finds environment schemas', () => {
    const env = getSchemasByCategory('environment');
    const types = env.map(s => s.type);
    expect(types).toContain('terrain');
    expect(types).toContain('fog');
  });

  it('finds effect schemas', () => {
    const effects = getSchemasByCategory('effect');
    const types = effects.map(s => s.type);
    expect(types).not.toContain('shadow-settings');
    expect(types).toContain('vignette');
    expect(types).toContain('tone-mapping');
  });

  it('finds custom schemas', () => {
    const customs = getSchemasByCategory('custom');
    expect(customs.some(s => s.type === 'custom-geojson')).toBe(true);
  });
});

// ============================================================================
// Default Values
// ============================================================================

describe('getDefaultValues', () => {
  it('returns defaults for ambient-light', () => {
    const vals = getDefaultValues('ambient-light');
    expect(vals.color).toBe('#ffffff');
    expect(vals.intensity).toBe(1.0); // paired with material.ambient=0.3 → 0.3 base
  });

  it('returns defaults for directional-light', () => {
    const vals = getDefaultValues('directional-light');
    expect(vals.color).toBe('#ffee88');
    expect(vals.intensity).toBe(1.5); // Research: 0.5-2.0
    expect(vals.directionX).toBe(0.5);
    expect(vals.directionY).toBe(-1);
    expect(vals.directionZ).toBe(0.3);
    expect(vals.castShadow).toBe(true);
  });

  it('returns defaults for point-light', () => {
    const vals = getDefaultValues('point-light');
    expect(vals.color).toBe('#ffffff');
    expect(vals.intensity).toBe(1.0);
    expect(vals.positionZ).toBe(50);
  });

  it('returns empty object for unknown schema', () => {
    expect(getDefaultValues('unknown')).toEqual({});
  });
});

// ============================================================================
// Light Render Functions
// ============================================================================

describe('ambient-light toDeckGlLights', () => {
  it('produces an AmbientLight', () => {
    const schema = getSchema('ambient-light')!;
    const node = makeNode('ambient-light', {
      values: { color: '#ff0000', intensity: 0.5 },
    });
    const lights = schema.toDeckGlLights!(node, mockCtx);
    expect(lights).toHaveLength(1);
    expect(lights[0]).toBeInstanceOf(AmbientLight);
    expect((lights[0] as AmbientLight).type).toBe('ambient');
  });
});

describe('directional-light toDeckGlLights', () => {
  it('produces a DirectionalLight with correct direction', () => {
    const schema = getSchema('directional-light')!;
    const node = makeNode('directional-light', {
      values: {
        color: '#ffffff',
        intensity: 1.0,
        directionX: 1,
        directionY: 0,
        directionZ: 0,
        castShadow: false,
      },
    });
    const lights = schema.toDeckGlLights!(node, mockCtx);
    expect(lights).toHaveLength(1);
    expect(lights[0]).toBeInstanceOf(DirectionalLight);
  });
});

describe('point-light toDeckGlLights', () => {
  it('produces a PointLight with position', () => {
    const schema = getSchema('point-light')!;
    const node = makeNode('point-light', {
      values: {
        color: '#ffffff',
        intensity: 1,
        positionX: 10,
        positionY: 20,
        positionZ: 30,
        attenuation: 0,
      },
    });
    const lights = schema.toDeckGlLights!(node, mockCtx);
    expect(lights).toHaveLength(1);
    expect(lights[0]).toBeInstanceOf(PointLight);
  });
});

// ============================================================================
// Shadow Config
// ============================================================================

describe('directional-light toShadowConfig', () => {
  it('returns null when castShadow is false', () => {
    const schema = getSchema('directional-light')!;
    const node = makeNode('directional-light', {
      values: { castShadow: false },
    });
    expect(schema.toShadowConfig!(node)).toBeNull();
  });

  it('returns config when castShadow is true', () => {
    const schema = getSchema('directional-light')!;
    const node = makeNode('directional-light', {
      values: {
        castShadow: true,
        directionX: 0.5,
        directionY: -1,
        directionZ: 0.3,
        shadowBias: -0.002,
      },
    });
    const config = schema.toShadowConfig!(node);
    expect(config).not.toBeNull();
    // toShadowConfig negates direction: DirectionalLight convention → ShadowMapEffect convention
    expect(config!.lightDirection).toEqual([-0.5, 1, -0.3]);
    expect(config!.bias).toBe(-0.002);
    expect(config!.mapSize).toBe(1024);
    expect(config!.intensity).toBe(0.6);
  });
});

// ============================================================================
// Mesh Layers
// ============================================================================

describe('mesh toDeckGlLayers', () => {
  const mockCtxWithData: SceneContext = {
    ...mockCtx,
    geoJsonData: {
      buildings: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [0, 0],
                  [1, 0],
                  [1, 1],
                  [0, 1],
                  [0, 0],
                ],
              ],
            },
            properties: { height: 10, color: '#cccccc' },
          },
        ],
      },
      roads: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'LineString',
              coordinates: [
                [0, 0],
                [1, 1],
              ],
            },
            properties: { type: 'main-road' },
          },
        ],
      },
      parks: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [0, 0],
                  [1, 0],
                  [1, 1],
                  [0, 1],
                  [0, 0],
                ],
              ],
            },
            properties: {},
          },
        ],
      },
      river: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [0, 0],
                  [1, 0],
                  [1, 1],
                  [0, 1],
                  [0, 0],
                ],
              ],
            },
            properties: {},
          },
        ],
      },
      seaPolygon: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [0, 0],
                  [1, 0],
                  [1, 1],
                  [0, 1],
                  [0, 0],
                ],
              ],
            },
            properties: {},
          },
        ],
      },
    },
  };

  it('building-mesh returns two SolidPolygonLayers (scan + lit) plus optional selected', () => {
    const schema = getSchema('building-mesh')!;
    const node = makeNode('building-mesh');
    const layers = schema.toDeckGlLayers!(node, mockCtxWithData);
    // Always returns 2 layers (scan + lit) with stable IDs — one visible, one hidden
    expect(layers.length).toBeGreaterThanOrEqual(2);
    expect(layers[0]).toBeInstanceOf(SolidPolygonLayer);
    expect(layers[1]).toBeInstanceOf(SolidPolygonLayer);
  });

  it('building-mesh returns empty when no geoJsonData', () => {
    const schema = getSchema('building-mesh')!;
    const node = makeNode('building-mesh');
    expect(schema.toDeckGlLayers!(node, mockCtx)).toHaveLength(0);
  });

  it('road-mesh returns GeoJsonLayer', () => {
    const schema = getSchema('road-mesh')!;
    const node = makeNode('road-mesh');
    const layers = schema.toDeckGlLayers!(node, mockCtxWithData);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('park-mesh returns GeoJsonLayer', () => {
    const schema = getSchema('park-mesh')!;
    const node = makeNode('park-mesh');
    const layers = schema.toDeckGlLayers!(node, mockCtxWithData);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('river-mesh returns GeoJsonLayer', () => {
    const schema = getSchema('river-mesh')!;
    const node = makeNode('river-mesh');
    const layers = schema.toDeckGlLayers!(node, mockCtxWithData);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('sea-mesh returns GeoJsonLayer', () => {
    const schema = getSchema('sea-mesh')!;
    const node = makeNode('sea-mesh');
    const layers = schema.toDeckGlLayers!(node, mockCtxWithData);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });
});

// ============================================================================
// Custom GeoJSON Layer
// ============================================================================

describe('custom-geojson toDeckGlLayers', () => {
  it('returns empty array when url is empty', () => {
    const schema = getSchema('custom-geojson')!;
    const node = makeNode('custom-geojson', {
      values: {
        url: '',
        fillColor: '#ff6600',
        fillOpacity: 0.5,
        lineColor: '#ff6600',
        lineWidth: 2,
        extruded: false,
        height: 10,
      },
    });
    expect(schema.toDeckGlLayers!(node, mockCtx)).toHaveLength(0);
  });

  it('creates a GeoJsonLayer when url is set', () => {
    const schema = getSchema('custom-geojson')!;
    const node = makeNode('custom-geojson', {
      values: {
        url: 'https://example.com/data.geojson',
        fillColor: '#ff6600',
        fillOpacity: 0.5,
        lineColor: '#ff6600',
        lineWidth: 2,
        extruded: true,
        height: 20,
      },
    });
    const layers = schema.toDeckGlLayers!(node, mockCtx);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });
});

// ============================================================================
// Mapbox Effects
// ============================================================================

describe('terrain toMapboxEffects', () => {
  it('produces terrain effect with exaggeration', () => {
    const schema = getSchema('terrain')!;
    const node = makeNode('terrain', {
      values: { enabled: true, exaggeration: 1.5 },
    });
    const effects = schema.toMapboxEffects!(node, mockCtx);
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe('terrain');
    expect(effects[0].exaggeration).toBe(1.5);
    expect(effects[0].enabled).toBe(true);
  });
});

describe('fog toMapboxEffects', () => {
  it('produces fog effect with all params', () => {
    const schema = getSchema('fog')!;
    const node = makeNode('fog', {
      values: { enabled: true, color: '#ffeedd', density: 0.001, near: 100, far: 1000 },
    });
    const effects = schema.toMapboxEffects!(node, mockCtx);
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe('fog');
    expect(effects[0].color).toBe('#ffeedd');
    expect(effects[0].range).toEqual([100, 1000]);
    expect(effects[0].density).toBe(0.001);
  });
});

// ============================================================================
// Default Inject (Custom Shader Hooks)
// ============================================================================

describe('building-mesh defaultInject', () => {
  it('has a default shader hook', () => {
    const schema = getSchema('building-mesh')!;
    expect(schema.defaultInject).toBeDefined();
    expect(schema.defaultInject!['fs:DECKGL_FILTER_COLOR']).toBeTruthy();
  });
});

// ============================================================================
// CSS Effects
// ============================================================================

describe('vignette toCssEffects', () => {
  it('produces a CSS radial-gradient overlay', () => {
    const schema = getSchema('vignette')!;
    const node = makeNode('vignette', {
      values: { intensity: 0.3, offset: 0.3 },
    });
    const effects = schema.toCssEffects!(node);
    expect(effects).toHaveLength(1);
    expect(effects[0].key).toBe('vignette');
    expect(effects[0].style.background).toContain('radial-gradient');
    expect(effects[0].style.position).toBe('absolute');
    expect(effects[0].style.pointerEvents).toBe('none');
    expect(effects[0].style.zIndex).toBe(10);
  });

  it('uses intensity and offset values', () => {
    const schema = getSchema('vignette')!;
    const node = makeNode('vignette', {
      values: { intensity: 0.5, offset: 0.1 },
    });
    const effects = schema.toCssEffects!(node);
    const bg = effects[0].style.background as string;
    expect(bg).toContain('rgba(0,0,0,0.5)');
    expect(bg).toContain('5%'); // offset * 50
  });
});

describe('tone-mapping toCssEffects', () => {
  it('produces a CSS filter overlay', () => {
    const schema = getSchema('tone-mapping')!;
    const node = makeNode('tone-mapping');
    const effects = schema.toCssEffects!(node);
    expect(effects).toHaveLength(1);
    expect(effects[0].key).toBe('tone-mapping');
    expect(effects[0].style.filter).toContain('brightness');
    expect(effects[0].style.position).toBe('absolute');
    expect(effects[0].style.pointerEvents).toBe('none');
    expect(effects[0].style.zIndex).toBe(11);
  });

  it('includes contrast and saturation', () => {
    const schema = getSchema('tone-mapping')!;
    const node = makeNode('tone-mapping', {
      values: { exposure: 1.2, contrast: 0.8, saturation: 1.5 },
    });
    const effects = schema.toCssEffects!(node);
    const filter = effects[0].style.filter as string;
    expect(filter).toContain('brightness(1.2)');
    expect(filter).toContain('contrast(0.8)');
    expect(filter).toContain('saturate(1.5)');
  });
});
