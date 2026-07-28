/**
 * buildThreeJsScene — Converts scene graph nodes into three.js Object3D[]
 *
 * Parallel to buildSceneGraphPipeline but produces three.js objects instead
 * of deck.gl layers. Same SceneNode[] input, different output target.
 *
 * Takes raw domain data (buildings + mapData) which is converted to
 * geoJsonData internally for schema compatibility. This keeps the geoJson
 * concern inside the SceneGraph layer, not in ThreeScene3D.
 *
 * Pure function (not a React hook) — wrap in useMemo() when used in components.
 */
import * as THREE from 'three';
import { SCENE_ELEMENT_SCHEMAS } from './sceneElementSchemas';
import type { SceneNode, SceneContext } from './types';
import type { Building } from '../../Domain/Entities/Building';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';

/**
 * Result of the three.js scene pipeline
 */
export interface ThreeScenePipeline {
  objects: THREE.Object3D[];
}

/**
 * Build geoJsonData from raw domain data (internal — geoJson is a deck.gl concern)
 */
function buildGeoJsonData(
  buildings: Building[],
  mapData: GeneratedMapData,
  center: { lat: number; lon: number },
): SceneContext['geoJsonData'] {
  // Convert buildings to GeoJSON features
  const buildingFeatures = buildings.map(b => ({
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [
        b.footprint.map(
          p =>
            [
              center.lon + p.x / 111320 / Math.cos((center.lat * Math.PI) / 180),
              center.lat - p.y / 111320,
            ] as [number, number],
        ),
      ],
    },
    properties: {
      height: b.height,
      buildingId: b.id,
    },
  }));

  // Roads
  const roadFeatures = [
    ...mapData.roads.main.map(r => roadToFeature(r, center, 'main-road')),
    ...mapData.roads.major.map(r => roadToFeature(r, center, 'major-road')),
    ...mapData.roads.minor.map(r => roadToFeature(r, center, 'minor-road')),
    ...(mapData.coastlineRoads?.map(r => roadToFeature(r, center, 'coastline')) ?? []),
  ];

  // Parks
  const parkFeatures = mapData.parks.map(p => polygonToFeature(p, center));

  // River
  const riverFeatures = mapData.riverPolygon
    ? [polygonToFeature(mapData.riverPolygon, center)]
    : [];

  // Sea
  const seaFeatures = mapData.seaPolygon ? [polygonToFeature(mapData.seaPolygon, center)] : [];

  return {
    buildings: { type: 'FeatureCollection', features: buildingFeatures },
    roads: { type: 'FeatureCollection', features: roadFeatures },
    parks: { type: 'FeatureCollection', features: parkFeatures },
    river: { type: 'FeatureCollection', features: riverFeatures },
    seaPolygon: { type: 'FeatureCollection', features: seaFeatures },
  };
}

function roadToFeature(
  points: Array<{ x: number; y: number }>,
  center: { lat: number; lon: number },
  type: string,
) {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
  return {
    type: 'Feature' as const,
    geometry: {
      type: 'LineString' as const,
      coordinates: points.map(
        p =>
          [center.lon + p.x / metersPerDegreeLon, center.lat - p.y / metersPerDegreeLat] as [
            number,
            number,
          ],
      ),
    },
    properties: { type, roadType: type },
  };
}

function polygonToFeature(
  polygon: Array<{ x: number; y: number }>,
  center: { lat: number; lon: number },
) {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = 111320 * Math.cos((center.lat * Math.PI) / 180);
  return {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [
        [
          ...polygon.map(
            p =>
              [center.lon + p.x / metersPerDegreeLon, center.lat - p.y / metersPerDegreeLat] as [
                number,
                number,
              ],
          ),
          // Close polygon
          (() => {
            const p0 = polygon[0];
            return [
              center.lon + p0.x / metersPerDegreeLon,
              center.lat - p0.y / metersPerDegreeLat,
            ] as [number, number];
          })(),
        ],
      ],
    },
    properties: {},
  };
}

/**
 * Extended context with raw domain data for standalone operation
 */
export interface ThreeSceneContext extends SceneContext {
  /** Raw buildings array (alternative to geoJsonData) */
  buildings?: Building[];
  /** Raw map generation data (alternative to geoJsonData) */
  mapData?: GeneratedMapData;
  /** Geographic center for coordinate conversion */
  geoCenter?: { lat: number; lon: number };
}

/**
 * Convert an array of SceneNodes into three.js Object3D[]
 *
 * Iterates enabled nodes, calls toThreeJsObjects() on each matching schema,
 * and collects the results. If raw domain data is provided, geoJsonData is
 * auto-constructed internally so ThreeScene3D doesn't need to import geoJson utils.
 */
export function buildThreeJsScene(nodes: SceneNode[], ctx: ThreeSceneContext): ThreeScenePipeline {
  // Auto-build geoJsonData from raw domain data if available and not already set
  let effectiveCtx: SceneContext = ctx;
  if (!ctx.geoJsonData && ctx.buildings && ctx.mapData && ctx.geoCenter) {
    effectiveCtx = {
      ...ctx,
      geoJsonData: buildGeoJsonData(ctx.buildings, ctx.mapData, ctx.geoCenter),
    };
  }

  const objects: THREE.Object3D[] = [];

  for (const node of nodes) {
    if (!node.enabled) continue;

    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toThreeJsObjects) continue;

    try {
      const result = schema.toThreeJsObjects(node, effectiveCtx);
      if (result && result.length > 0) {
        objects.push(...result);
      }
    } catch (err) {
      console.warn(
        `[buildThreeJsScene] Error processing node "${node.id}" (${node.schemaType}):`,
        err,
      );
    }
  }

  return { objects };
}

/**
 * Schema types that produce THREE.js objects from sceneNodes
 * without requiring geoJsonData (lights + custom-geojson)
 */
const NON_GEO_SCHEMA_TYPES = [
  'point-light',
  'camera-light',
  'sun-light',
  'custom-geojson',
  'spot-light',
  'rect-area-light',
  'hemisphere-light',
  'primitive-mesh',
];

/**
 * Extract non-geometry objects from sceneNodes by calling toThreeJsObjects
 * on schema types that don't need geoJsonData.
 *
 * Light schemas and custom-geojson use cached/pre-fetched data
 * rather than locally-generated geoJsonData.
 */
export function buildThreeJsNonGeoObjects(
  nodes: SceneNode[],
  ctx: SceneContext = { center: [0, 0] },
): THREE.Object3D[] {
  const objects: THREE.Object3D[] = [];

  for (const node of nodes) {
    if (!node.enabled) continue;
    if (!NON_GEO_SCHEMA_TYPES.includes(node.schemaType)) continue;

    const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
    if (!schema?.toThreeJsObjects) continue;

    try {
      const result = schema.toThreeJsObjects(node, ctx);
      if (result && result.length > 0) {
        objects.push(...result);
      }
    } catch (err) {
      console.warn(
        `[buildThreeJsNonGeoObjects] Error processing node "${node.id}" (${node.schemaType}):`,
        err,
      );
    }
  }

  return objects;
}

/**
 * Deprecated — use buildThreeJsNonGeoObjects instead.
 * Kept for backward compatibility.
 */
export function buildThreeJsLights(nodes: SceneNode[]): THREE.Light[] {
  const result = buildThreeJsNonGeoObjects(nodes);
  return result.filter((o): o is THREE.Light => o instanceof THREE.Light);
}
