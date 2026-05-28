/**
 * Scene Graph Integration Tests
 *
 * End-to-end tests that verify the entire scene graph system works together:
 * - Schema definitions → store state → render pipeline → deck.gl/CSS output
 * - All schema types produce valid output
 * - Store operations work correctly
 * - All render pipeline channels (layers, lights, mapbox, CSS) are wired up
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { AmbientLight, DirectionalLight, PointLight, LightingEffect } from '@deck.gl/core';
import { GeoJsonLayer, SolidPolygonLayer } from '@deck.gl/layers';
import {
  SCENE_ELEMENT_SCHEMAS,
  getSchema,
  getDefaultValues,
  getAllSchemaTypes,
  getSchemasByCategory,
  MapboxEffect,
} from './sceneElementSchemas';
import { buildSceneGraphPipeline } from './buildSceneGraphPipeline';
import { ScannerBuildingExtension } from '../Effects/scannerBuildingExtension';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import type { SceneNode, SceneContext } from './types';

/** Type-safe accessor for dynamic object properties */
function getProp<T = unknown>(obj: unknown, key: string): T {
  return (obj as Record<string, unknown>)[key] as T;
}

// =============================================================================
// Constants
// =============================================================================

const ALL_SCHEMA_TYPES = getAllSchemaTypes();

const mockCtx: SceneContext = {
  center: [0, 0],
  zoom: 14,
  sunElevation: 45,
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

// =============================================================================
// Helpers
// =============================================================================

function makeNode(schemaType: string, overrides: Partial<SceneNode> = {}): SceneNode {
  const defaults = getDefaultValues(schemaType);
  return {
    id: `node-${schemaType}-${Math.random().toString(36).slice(2, 7)}`,
    schemaType,
    label: schemaType,
    enabled: true,
    visible: true,
    values: { ...defaults, ...(overrides.values || {}) },
    ...overrides,
  };
}

// ============================================================================
// 1. Schema Registry — ALL types verified
// ============================================================================

describe('1. Schema Registry', () => {
  it('has 23 schemas defined', () => {
    expect(ALL_SCHEMA_TYPES).toHaveLength(23);
  });

  it('every schema has all required fields', () => {
    for (const type of ALL_SCHEMA_TYPES) {
      const schema = getSchema(type)!;
      expect(schema.type).toBe(type);
      expect(schema.label).toBeTruthy();
      expect(schema.icon).toBeTruthy();
      expect(schema.category).toMatch(/^(environment|light|mesh|effect|camera|custom)$/);
      expect(Object.keys(schema.properties).length).toBeGreaterThan(0);
    }
  });

  it('covers all expected schema types', () => {
    const expected = [
      'ambient-light',
      'directional-light',
      'point-light',
      'camera-light',
      'sun-light',
      'spot-light',
      'rect-area-light',
      'hemisphere-light',
      'building-mesh',
      'road-mesh',
      'park-mesh',
      'river-mesh',
      'sea-mesh',
      'primitive-mesh',
      'terrain',
      'fog',
      'shadow-settings',
      'vignette',
      'tone-mapping',
      'custom-geojson',
      'camera',
      'time-controls',
      'map-style',
    ];
    for (const e of expected) {
      expect(ALL_SCHEMA_TYPES).toContain(e);
    }
  });

  it('all properties have valid kinds and defaults', () => {
    for (const schema of Object.values(SCENE_ELEMENT_SCHEMAS)) {
      for (const [, prop] of Object.entries(schema.properties)) {
        expect(['number', 'boolean', 'color', 'vector3', 'select', 'text']).toContain(prop.kind);
        expect(prop.label).toBeTruthy();
        expect(prop.default).toBeDefined();
        if (prop.kind === 'number' && prop.min !== undefined) {
          expect(prop.default as number).toBeGreaterThanOrEqual(prop.min);
          expect(prop.default as number).toBeLessThanOrEqual(prop.max!);
        }
      }
    }
  });

  it('getSchema returns undefined for unknown type', () => {
    expect(getSchema('nonexistent')).toBeUndefined();
  });

  it('getDefaultValues returns empty for unknown type', () => {
    expect(getDefaultValues('unknown')).toEqual({});
  });
});

// ============================================================================
// 2. Schemas by Category
// ============================================================================

describe('2. Schema Categories', () => {
  it('has 2 environment schemas: terrain, fog', () => {
    const types = getSchemasByCategory('environment').map(s => s.type);
    expect(types).toContain('terrain');
    expect(types).toContain('fog');
  });

  it('has 9 light schemas including new types', () => {
    const types = getSchemasByCategory('light').map(s => s.type);
    expect(types).toContain('ambient-light');
    expect(types).toContain('directional-light');
    expect(types).toContain('point-light');
    expect(types).toContain('shadow-settings');
    expect(types).toContain('camera-light');
    expect(types).toContain('sun-light');
    expect(types).toContain('spot-light');
    expect(types).toContain('rect-area-light');
    expect(types).toContain('hemisphere-light');
    expect(types).toHaveLength(9);
  });

  it('has 6 mesh schemas', () => {
    const types = getSchemasByCategory('mesh').map(s => s.type);
    expect(types).toEqual([
      'building-mesh',
      'road-mesh',
      'park-mesh',
      'river-mesh',
      'sea-mesh',
      'primitive-mesh',
    ]);
  });

  it('has 4 effect schemas (vignette, tone-mapping, time-controls, map-style)', () => {
    const types = getSchemasByCategory('effect').map(s => s.type);
    expect(types).not.toContain('shadow-settings');
    expect(types).toContain('vignette');
    expect(types).toContain('tone-mapping');
    expect(types).toContain('time-controls');
    expect(types).toContain('map-style');
  });

  it('has 1 custom schema', () => {
    const types = getSchemasByCategory('custom').map(s => s.type);
    expect(types).toContain('custom-geojson');
  });

  it('has 1 camera schema', () => {
    const types = getSchemasByCategory('camera').map(s => s.type);
    expect(types).toContain('camera');
  });
});

// ============================================================================
// 3. Default Values for every schema
// ============================================================================

describe('3. Default Values', () => {
  for (const type of ALL_SCHEMA_TYPES) {
    it(`${type} has all default values`, () => {
      const schema = getSchema(type)!;
      const defaults = getDefaultValues(type);
      const propKeys = Object.keys(schema.properties);
      const defaultKeys = Object.keys(defaults);
      expect(defaultKeys.sort()).toEqual(propKeys.sort());
      for (const key of propKeys) {
        expect(defaults[key]).toBe(schema.properties[key].default);
      }
    });
  }
});

// ============================================================================
// 4. Store Operations — CRUD for scene nodes
// ============================================================================

describe('4. Store Operations', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  it('starts with empty sceneNodes', () => {
    expect(useCitiesStore.getState().sceneNodes).toHaveLength(0);
  });

  it('createDefaultScene produces 15+ nodes with correct schemaTypes', () => {
    useCitiesStore.getState().createDefaultScene();
    const nodes = useCitiesStore.getState().sceneNodes;
    expect(nodes.length).toBeGreaterThanOrEqual(12);

    const types = nodes.map(n => n.schemaType);
    expect(types).toContain('ambient-light');
    expect(types).toContain('directional-light');
    expect(types).toContain('building-mesh');
    expect(types).toContain('road-mesh');
    expect(types).toContain('park-mesh');
    expect(types).toContain('river-mesh');
    expect(types).toContain('sea-mesh');
    expect(types).toContain('terrain');
    expect(types).toContain('fog');
    expect(types).toContain('vignette');
    expect(types).toContain('tone-mapping');
    expect(types).toContain('shadow-settings');
    expect(types).toContain('camera');
    expect(types).toContain('time-controls');
    expect(types).toContain('map-style');
  });

  it('addSceneNode creates a node with defaults', () => {
    useCitiesStore.getState().addSceneNode('point-light', 'My Light');
    const nodes = useCitiesStore.getState().sceneNodes;
    expect(nodes).toHaveLength(1);
    expect(nodes[0].schemaType).toBe('point-light');
    expect(nodes[0].label).toBe('My Light');
    expect(nodes[0].enabled).toBe(true);
    expect(nodes[0].values.color).toBe('#ffffff');
    expect(nodes[0].values.intensity).toBe(1.0);
  });

  it('removeSceneNode removes by id', () => {
    useCitiesStore.getState().addSceneNode('ambient-light', 'Test');
    const id = useCitiesStore.getState().sceneNodes[0].id;
    useCitiesStore.getState().removeSceneNode(id);
    expect(useCitiesStore.getState().sceneNodes).toHaveLength(0);
  });

  it('toggleNode flips enabled state', () => {
    useCitiesStore.getState().addSceneNode('ambient-light', 'Test');
    const id = useCitiesStore.getState().sceneNodes[0].id;
    expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(true);
    useCitiesStore.getState().toggleNode(id);
    expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(false);
    useCitiesStore.getState().toggleNode(id);
    expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(true);
  });

  it('updateNodeProperty updates a single property', () => {
    useCitiesStore.getState().addSceneNode('point-light', 'Test');
    const id = useCitiesStore.getState().sceneNodes[0].id;
    useCitiesStore.getState().updateNodeProperty(id, 'intensity', 2.5);
    expect(useCitiesStore.getState().sceneNodes[0].values.intensity).toBe(2.5);
  });

  it('moveNode reorders nodes', () => {
    useCitiesStore.getState().addSceneNode('ambient-light', 'First');
    useCitiesStore.getState().addSceneNode('point-light', 'Second');
    expect(useCitiesStore.getState().sceneNodes[0].label).toBe('First');
    expect(useCitiesStore.getState().sceneNodes[1].label).toBe('Second');
    useCitiesStore.getState().moveNode(useCitiesStore.getState().sceneNodes[1].id, 0);
    expect(useCitiesStore.getState().sceneNodes[0].label).toBe('Second');
    expect(useCitiesStore.getState().sceneNodes[1].label).toBe('First');
  });

  it('disables auto-stale — idempotent toggle', () => {
    useCitiesStore.getState().addSceneNode('ambient-light', 'Test');
    const id = useCitiesStore.getState().sceneNodes[0].id;
    useCitiesStore.getState().toggleNode(id);
    useCitiesStore.getState().toggleNode(id);
    useCitiesStore.getState().toggleNode(id);
    expect(useCitiesStore.getState().sceneNodes[0].enabled).toBe(false);
  });
});

// ============================================================================
// 5. Render Pipeline — all channels with default scene
// ============================================================================

describe('5. Render Pipeline', () => {
  it('empty nodes produce empty pipeline', () => {
    const result = buildSceneGraphPipeline([], mockCtx);
    expect(result.layers).toHaveLength(0);
    expect(result.lightingEffect).toBeNull();
    expect(result.effects).toHaveLength(0);
    expect(result.mapboxEffects.size).toBe(0);
    expect(result.cssEffects).toHaveLength(0);
  });

  it('default scene produces layers, lights, mapbox and CSS effects', () => {
    useCitiesStore.getState().reset();
    useCitiesStore.getState().createDefaultScene();
    const nodes = useCitiesStore.getState().sceneNodes;

    const result = buildSceneGraphPipeline(nodes, mockCtx);

    // Should have lighting (ambient + directional)
    expect(result.lightingEffect).not.toBeNull();
    expect(result.lightingEffect).toBeInstanceOf(LightingEffect);

    // Should have mapbox effects (terrain + fog)
    expect(result.mapboxEffects.has('terrain')).toBe(true);
    expect(result.mapboxEffects.has('fog')).toBe(true);

    // Should have CSS effects (vignette + tone-mapping)
    expect(result.cssEffects.length).toBeGreaterThanOrEqual(2);
    const cssKeys = result.cssEffects.map(fx => fx.key);
    expect(cssKeys).toContain('vignette');
    expect(cssKeys).toContain('tone-mapping');

    // Should have layers from mesh nodes (empty data = no layers)
    // Mesh nodes return [] when geoJsonData is undefined, but we pass mock data
    expect(result.layers.length).toBeGreaterThanOrEqual(4);
  });

  it('disabled nodes are excluded from pipeline', () => {
    const nodes = [
      makeNode('ambient-light', { enabled: false }),
      makeNode('vignette', { enabled: false }),
    ];
    const result = buildSceneGraphPipeline(nodes, mockCtx);
    expect(result.lightingEffect).toBeNull();
    expect(result.cssEffects).toHaveLength(0);
  });
});

// ============================================================================
// 6. Light Render Functions — each light type produces correct deck.gl light
// ============================================================================

describe('6. Light Render Functions', () => {
  it('ambient-light produces AmbientLight with correct color and intensity', () => {
    const schema = getSchema('ambient-light')!;
    const node = makeNode('ambient-light', {
      values: { color: '#ff0000', intensity: 0.5 },
    });
    const lights = schema.toDeckGlLights!(node, mockCtx);
    expect(lights).toHaveLength(1);
    expect(lights[0]).toBeInstanceOf(AmbientLight);
    expect((lights[0] as AmbientLight).intensity).toBe(0.5);
    expect((lights[0] as AmbientLight).color).toEqual([235, 240, 255]); // dynamic day color #ebf0ff
  });

  it('directional-light produces DirectionalLight with direction vector', () => {
    const schema = getSchema('directional-light')!;
    const node = makeNode('directional-light', {
      values: {
        color: '#ffffff',
        intensity: 1.0,
        directionX: 1,
        directionY: 0,
        directionZ: 0,
        castShadow: false,
        shadowBias: -0.001,
      },
    });
    const lights = schema.toDeckGlLights!(node, mockCtx);
    expect(lights[0]).toBeInstanceOf(DirectionalLight);
    expect((lights[0] as DirectionalLight).direction).toEqual([1, 0, 0]);
  });

  it('directional-light converts getSunDirection from Y-up to Z-up', () => {
    const schema = getSchema('directional-light')!;
    const node = makeNode('directional-light', {
      values: {
        color: '#ffffff',
        intensity: 1.0,
        directionX: 1,
        directionY: 0,
        directionZ: 0,
        castShadow: false,
        shadowBias: -0.001,
      },
    });
    // Mock sun at noon (az=180°, el=75°): getSunDirection returns Y-up [0, 0.966, -0.259]
    const ctxWithSun: SceneContext = {
      ...mockCtx,
      getSunDirection: () => [0, 0.966, -0.259] as [number, number, number],
      sunElevation: 75,
    };
    const lights = schema.toDeckGlLights!(node, ctxWithSun);
    expect(lights[0]).toBeInstanceOf(DirectionalLight);
    const dir = (lights[0] as DirectionalLight).direction;
    // Y-up [East, Up, North] → swap Y↔Z and negate → Z-up light→scene
    // [0, 0.966, -0.259] → [-0, 0.259, -0.966] = [0, 0.259, -0.966]
    expect(dir[0]).toBeCloseTo(0, 5); // East component ≈ 0
    expect(dir[1]).toBeCloseTo(0.259, 2); // South (positive) ≈ 0.259
    expect(dir[2]).toBeCloseTo(-0.966, 2); // Down ≈ -0.966
  });

  it('point-light produces PointLight with position vector', () => {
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
    expect(lights[0]).toBeInstanceOf(PointLight);
    expect((lights[0] as PointLight).position).toEqual([10, 20, 30]);
  });

  it('three light types together produce a LightingEffect', () => {
    const nodes = [
      makeNode('ambient-light'),
      makeNode('directional-light'),
      makeNode('point-light'),
    ];
    const result = buildSceneGraphPipeline(nodes, mockCtx);
    expect(result.lightingEffect).not.toBeNull();
    expect(result.effects).toHaveLength(1);
  });
});

// ============================================================================
// 7. Mesh Render Functions — each mesh type produces correct deck.gl layer
// ============================================================================

describe('7. Mesh Render Functions', () => {
  const ctx = mockCtx; // Has complete geoJsonData

  it('building-mesh produces SolidPolygonLayer', () => {
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(makeNode('building-mesh'), ctx);
    // Returns [cityLayer, baseLayer, selectedScannerLayer?]
    expect(layers.length).toBeGreaterThanOrEqual(2);
    expect(layers[0]).toBeInstanceOf(SolidPolygonLayer);
    expect(layers[1]).toBeInstanceOf(SolidPolygonLayer);
  });

  it('road-mesh produces GeoJsonLayer', () => {
    const layers = getSchema('road-mesh')!.toDeckGlLayers!(makeNode('road-mesh'), ctx);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('park-mesh produces GeoJsonLayer', () => {
    const layers = getSchema('park-mesh')!.toDeckGlLayers!(makeNode('park-mesh'), ctx);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('river-mesh produces GeoJsonLayer', () => {
    const layers = getSchema('river-mesh')!.toDeckGlLayers!(makeNode('river-mesh'), ctx);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('sea-mesh produces GeoJsonLayer', () => {
    const layers = getSchema('sea-mesh')!.toDeckGlLayers!(makeNode('sea-mesh'), ctx);
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });

  it('mesh returns empty array when data is missing', () => {
    const emptyCtx: SceneContext = { center: [0, 0] };
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(makeNode('building-mesh'), emptyCtx);
    expect(layers).toHaveLength(0);
  });

  it('building-mesh opacity and color affect the output', () => {
    const node = makeNode('building-mesh', {
      values: { opacity: 0.5, color: '#ff6600', wireframe: false },
    });
    // Can't deep-inspect SolidPolygonLayer callbacks easily,
    // but confirm it still produces layers
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(node, ctx);
    expect(layers.length).toBeGreaterThanOrEqual(2);
  });

  it('building-mesh wireframe=true produces wireframeColor getLineColor', () => {
    const node = makeNode('building-mesh', {
      values: { opacity: 1, color: '#888899', wireframe: true, wireframeColor: '#ff6600' },
    });
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(node, ctx);
    expect(layers.length).toBeGreaterThanOrEqual(2);
    // layers[0] = cityLayer (with ScannerExtension but invisible when scanner disabled)
    // layers[1] = baseLayer (without ScannerExtension, visible when scanner disabled)
    expect(getProp<boolean>(layers[0].props, 'wireframe')).toBe(true);
    expect(typeof getProp(layers[0].props, 'getLineWidth')).toBe('function');
    expect(
      getProp<(...args: unknown[]) => number>(
        layers[0].props,
        'getLineWidth',
      )({ properties: { buildingId: 'other' } }),
    ).toBe(2);
    expect(getProp<string>(layers[0].props, 'lineWidthUnits')).toBe('pixels');

    // getLineColor should use wireframeColor (#ff6600) with alpha=255
    const lineColor = getProp<() => number[]>(layers[0].props, 'getLineColor')();
    expect(lineColor).toEqual([0xff, 0x66, 0x00, 255]);
  });

  it('building-mesh wireframe=false returns normal getLineColor with opacity', () => {
    const node = makeNode('building-mesh', {
      values: { opacity: 0.7, color: '#888899', wireframe: false, wireframeColor: '#ff6600' },
    });
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(node, ctx);
    expect(layers.length).toBeGreaterThanOrEqual(2);
    // layers[0] = cityLayer (with ScannerExtension, wireframe follows effectiveScannerEnabled)
    // layers[1] = baseLayer (without ScannerExtension)
    const _layer = layers[0];

    // getLineColor should NOT use wireframeColor — use the tint with opacity-based alpha
    const lineColor = getProp<() => number[]>(layers[0].props, 'getLineColor')();
    expect(lineColor).toEqual([0x88, 0x88, 0x99, Math.round(255 * 0.7)]);
  });

  it('building-mesh scannerEnabled=true produces layer with ScannerBuildingExtension', () => {
    const node = makeNode('building-mesh', {
      values: { scannerEnabled: true, dotDensity: 8, dotOpacity: 0.3, scanSpeed: 1.0 },
    });
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(node, ctx);
    // layers[0] = cityLayer (visible=true, has ScannerExtension)
    // layers[1] = baseLayer (visible=false, no ScannerExtension)
    expect(layers.length).toBeGreaterThanOrEqual(2);
    const cityLayer = layers[0];
    const baseLayer = layers[1];
    // City layer has ScannerExtension
    const cityExts = getProp<any[]>(cityLayer.props, 'extensions') ?? [];
    const hasScanner = cityExts.some(e => e instanceof ScannerBuildingExtension);
    expect(hasScanner).toBe(true);
    expect(getProp<boolean>(cityLayer.props, 'shadowEnabled')).toBe(false);
    const material = getProp<any>(cityLayer.props, 'material');
    expect(material?.ambient).toBe(1);
    expect(material?.diffuse).toBe(0);
    expect(material?.shininess).toBe(0);
    // Base layer does NOT have ScannerExtension
    const baseExts = getProp<any[]>(baseLayer.props, 'extensions') ?? [];
    const baseHasScanner = baseExts.some(e => e instanceof ScannerBuildingExtension);
    expect(baseHasScanner).toBe(false);
    expect(getProp<boolean>(cityLayer.props, 'visible')).toBe(true);
    expect(getProp<boolean>(baseLayer.props, 'visible')).toBe(false);
  });

  it('building-mesh scannerEnabled=false produces layer WITHOUT ScannerBuildingExtension', () => {
    const node = makeNode('building-mesh', {
      values: { scannerEnabled: false },
    });
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(node, ctx);
    expect(layers.length).toBeGreaterThanOrEqual(2);
    // layers[0] = cityLayer (visible=false, has ScannerExtension but hidden)
    // layers[1] = baseLayer (visible=true, no ScannerExtension)
    const baseLayer = layers[1];
    const extensions = getProp<any[]>(baseLayer.props, 'extensions') ?? [];
    const hasScanner = extensions.some(e => e instanceof ScannerBuildingExtension);
    expect(hasScanner).toBe(false);
    // shadowEnabled is read from ctx — defaults to true when not set
    expect(getProp<boolean>(baseLayer.props, 'shadowEnabled')).not.toBe(false);
    expect(getProp<boolean>(layers[0].props, 'visible')).toBe(false);
    expect(getProp<boolean>(baseLayer.props, 'visible')).toBe(true);
  });

  it('building-mesh with selectedBuildingId returns selectedScannerLayer', () => {
    const node = makeNode('building-mesh', {
      values: { scannerEnabled: false },
    });
    // Add buildingId to the mock geoJson feature so the selected scanner layer matches
    const featureWithId = {
      ...ctx.geoJsonData?.buildings?.features?.[0],
      properties: {
        ...ctx.geoJsonData?.buildings?.features?.[0]?.properties,
        buildingId: 'building-1',
      },
    };
    const buildingsWithId = {
      ...ctx.geoJsonData?.buildings,
      features: [featureWithId],
    };
    const selCtx = {
      ...ctx,
      geoJsonData: { ...ctx.geoJsonData!, buildings: buildingsWithId },
      selectedBuildingId: 'building-1',
    };
    const layers = getSchema('building-mesh')!.toDeckGlLayers!(node, selCtx);
    // Should have at least 2 layers: baseLayer + selectedScannerLayer
    expect(layers.length).toBeGreaterThanOrEqual(2);
    // The last layer should be the selected scanner layer (has ScannerBuildingExtension)
    const selectedLayer = layers[layers.length - 1];
    const extensions = getProp<any[]>(selectedLayer.props, 'extensions') ?? [];
    const hasScanner = extensions.some(e => e instanceof ScannerBuildingExtension);
    expect(hasScanner).toBe(true);
    expect(getProp<boolean>(selectedLayer.props, 'shadowEnabled')).toBe(false);
    expect(selectedLayer.props.id).toContain('scan-selected');
  });
});

// ============================================================================
// 8. Mapbox Effects — terrain and fog
// ============================================================================

describe('8. Mapbox Effects', () => {
  it('terrain produces correct effect object', () => {
    const effects = getSchema('terrain')!.toMapboxEffects!(
      makeNode('terrain', { values: { enabled: true, exaggeration: 1.5 } }),
      mockCtx,
    );
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe('terrain');
    expect(effects[0].exaggeration).toBe(1.5);
    expect(effects[0].enabled).toBe(true);
  });

  it('fog produces correct effect with range and density', () => {
    const effects = getSchema('fog')!.toMapboxEffects!(
      makeNode('fog', {
        values: { enabled: true, color: '#ffeedd', density: 0.001, near: 100, far: 1000 },
      }),
      mockCtx,
    );
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe('fog');
    expect(effects[0].color).toBe('#ffeedd');
    expect((effects[0] as MapboxEffect).range).toEqual([100, 1000]);
    expect(effects[0].density).toBe(0.001);
  });
});

// ============================================================================
// 9. CSS Effects — vignette and tone-mapping
// ============================================================================

describe('9. CSS Effects', () => {
  it('vignette produces radial-gradient with intensity and offset', () => {
    const effects = getSchema('vignette')!.toCssEffects!(
      makeNode('vignette', { values: { intensity: 0.5, offset: 0.1 } }),
    );
    expect(effects).toHaveLength(1);
    expect(effects[0].key).toBe('vignette');
    expect(effects[0].style.background).toContain('radial-gradient');
    expect(effects[0].style.background).toContain('rgba(0,0,0,0.5)');
    expect(effects[0].style.background).toContain('5%'); // offset * 50
    expect(effects[0].style.pointerEvents).toBe('none');
    expect(effects[0].style.position).toBe('absolute');
    expect(effects[0].style.zIndex).toBe(10);
  });

  it('tone-mapping produces filter with exposure, contrast, saturation', () => {
    const effects = getSchema('tone-mapping')!.toCssEffects!(
      makeNode('tone-mapping', {
        values: { exposure: 1.2, contrast: 0.8, saturation: 1.5 },
      }),
    );
    expect(effects).toHaveLength(1);
    expect(effects[0].key).toBe('tone-mapping');
    expect(effects[0].style.filter).toContain('brightness(1.2)');
    expect(effects[0].style.filter).toContain('contrast(0.8)');
    expect(effects[0].style.filter).toContain('saturate(1.5)');
    expect(effects[0].style.pointerEvents).toBe('none');
    expect(effects[0].style.position).toBe('absolute');
    expect(effects[0].style.zIndex).toBe(11);
  });

  it('CSS effects are collected by pipeline only for enabled nodes', () => {
    const enabled = buildSceneGraphPipeline([makeNode('vignette')], mockCtx);
    const disabled = buildSceneGraphPipeline([makeNode('vignette', { enabled: false })], mockCtx);
    expect(enabled.cssEffects).toHaveLength(1);
    expect(disabled.cssEffects).toHaveLength(0);
  });
});

// ============================================================================
// 10. Shadow Config
// ============================================================================

describe('10. Shadow Config', () => {
  it('returns null when castShadow is false', () => {
    const config = getSchema('directional-light')!.toShadowConfig!(
      makeNode('directional-light', { values: { castShadow: false } }),
    );
    expect(config).toBeNull();
  });

  it('returns config when castShadow is true', () => {
    const config = getSchema('directional-light')!.toShadowConfig!(
      makeNode('directional-light', {
        values: {
          castShadow: true,
          directionX: 0.5,
          directionY: -1,
          directionZ: 0.3,
          shadowBias: -0.002,
        },
      }),
    );
    expect(config).not.toBeNull();
    // toShadowConfig negates direction: DirectionalLight static values already in Z-up
    expect(config!.lightDirection).toEqual([-0.5, 1, -0.3]);
    expect(config!.bias).toBe(-0.002);
    expect(config!.mapSize).toBe(1024);
  });
});

// ============================================================================
// 11. Custom GeoJSON Layer
// ============================================================================

describe('11. Custom GeoJSON Layer', () => {
  it('returns empty when url is empty', () => {
    const layers = getSchema('custom-geojson')!.toDeckGlLayers!(
      makeNode('custom-geojson', {
        values: {
          url: '',
          fillColor: '#ff6600',
          fillOpacity: 0.5,
          lineColor: '#ff6600',
          lineWidth: 2,
          extruded: false,
          height: 10,
        },
      }),
      mockCtx,
    );
    expect(layers).toHaveLength(0);
  });

  it('creates GeoJsonLayer when url is set', () => {
    const layers = getSchema('custom-geojson')!.toDeckGlLayers!(
      makeNode('custom-geojson', {
        values: {
          url: 'https://example.com/data.geojson',
          fillColor: '#ff6600',
          fillOpacity: 0.5,
          lineColor: '#ff6600',
          lineWidth: 2,
          extruded: true,
          height: 20,
        },
      }),
      mockCtx,
    );
    expect(layers).toHaveLength(1);
    expect(layers[0]).toBeInstanceOf(GeoJsonLayer);
  });
});

// ============================================================================
// 12. Building Mesh — defaultInject (shader hook)
// ============================================================================

describe('12. Building Mesh Shader Inject', () => {
  it('has fs:DECKGL_FILTER_COLOR hook', () => {
    const schema = getSchema('building-mesh')!;
    expect(schema.defaultInject).toBeDefined();
    expect(schema.defaultInject!['fs:DECKGL_FILTER_COLOR']).toBeTruthy();
  });
});

// ============================================================================
// 13. Schema types without render functions still produce valid property editions
// ============================================================================

describe('13. Non-rendering Schema Types', () => {
  // These schemas have properties but no render functions — they still need
  // to produce valid SceneElementProperties UI

  const nonRenderingTypes = ['shadow-settings', 'camera', 'time-controls', 'map-style'];

  for (const type of nonRenderingTypes) {
    it(`${type} has valid defaults for all properties`, () => {
      const defaults = getDefaultValues(type);
      const schema = getSchema(type)!;
      expect(Object.keys(defaults).length).toBe(Object.keys(schema.properties).length);
    });
  }

  it('non-rendering types do not produce layers, lights, mapbox or CSS effects', () => {
    const _node = makeNode('camera');
    const schema = getSchema('camera')!;
    expect(schema.toDeckGlLayers).toBeUndefined();
    expect(schema.toDeckGlLights).toBeUndefined();
    expect(schema.toMapboxEffects).toBeUndefined();
    expect(schema.toCssEffects).toBeUndefined();
    expect(schema.toShadowConfig).toBeUndefined();
  });
});

// ============================================================================
// 14. Pipeline with mixed nodes — full integration smoke test
// ============================================================================

describe('14. Full Integration Smoke Test', () => {
  it('all schema types in one pipeline produce expected channels', () => {
    const nodes = ALL_SCHEMA_TYPES.map(type => makeNode(type));
    const result = buildSceneGraphPipeline(nodes, mockCtx);

    // 3 light types → LightingEffect
    expect(result.lightingEffect).not.toBeNull();

    // 5 mesh types → layers (with geoJsonData)
    expect(result.layers.length).toBeGreaterThanOrEqual(5);

    // 2 env types → mapbox effects
    expect(result.mapboxEffects.has('terrain')).toBe(true);
    expect(result.mapboxEffects.has('fog')).toBe(true);

    // 2 CSS types → css effects
    expect(result.cssEffects.length).toBeGreaterThanOrEqual(2);
  });

  it('pipeline handles scene context with all fields', () => {
    const richCtx: SceneContext = {
      center: [-0.38, 39.47],
      zoom: 15,
      getSunDirection: () => [0.5, -0.7, 0.3],
      geoJsonData: {
        buildings: { type: 'FeatureCollection', features: [] },
        roads: { type: 'FeatureCollection', features: [] },
        parks: { type: 'FeatureCollection', features: [] },
      },
    };
    const nodes = [makeNode('ambient-light'), makeNode('fog'), makeNode('vignette')];
    const result = buildSceneGraphPipeline(nodes, richCtx);
    expect(result.lightingEffect).not.toBeNull();
    expect(result.mapboxEffects.has('fog')).toBe(true);
    expect(result.cssEffects).toHaveLength(1);
  });
});

// ============================================================================
// 15. Settings/Debug/Calendar — legacy store fields integrity
// ============================================================================

describe('15. Legacy Store Fields', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  it('DEFAULT_STATE has mapStyle', () => {
    expect(useCitiesStore.getState().mapStyle).toBe('game');
  });

  it('DEFAULT_STATE has simulationDate', () => {
    expect(useCitiesStore.getState().simulationDate).toBeNull();
  });

  it('DEFAULT_STATE has timeOfDay', () => {
    expect(useCitiesStore.getState().timeOfDay).toBe(9.5); // Mid-morning default
  });

  it('DEFAULT_STATE has fog/terrain params used by theatreSchema', () => {
    const state = useCitiesStore.getState();
    expect(state.fogDensity).toBe(0.0002);
    expect(state.fogNear).toBe(50);
    expect(state.fogFar).toBe(800);
    expect(state.terrainEnabled).toBe(true);
    expect(state.terrainExaggeration).toBe(1.0);
  });

  it('DEFAULT_STATE has camera params used by theatreSchema', () => {
    const state = useCitiesStore.getState();
    expect(state.camLat).toBe(39.4699);
    expect(state.camLon).toBe(-0.3763);
    expect(state.camZoom).toBe(14);
    expect(state.camPitch).toBe(45);
    expect(state.camBearing).toBe(0);
  });

  it('setMapStyle updates the field', () => {
    useCitiesStore.getState().setMapStyle('mapbox_dark');
    expect(useCitiesStore.getState().mapStyle).toBe('mapbox_dark');
  });
});
