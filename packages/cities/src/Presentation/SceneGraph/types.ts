import type { FeatureCollection } from 'geojson';

/**
 * SceneNode — a single node in the scene graph
 *
 * Each node represents a renderable/controllable element:
 * lights, meshes (buildings, roads, etc.), environment (terrain, fog),
 * effects (vignette, shadows, tone-mapping), and custom layers.
 *
 * The schemaType determines which SceneElementSchema drives the node's
 * properties, rendering logic, and UI controls.
 */
export interface SceneNode {
  id: string;
  schemaType: string;
  label: string;
  enabled: boolean;
  visible: boolean;
  values: Record<string, unknown>;
  /** If true, node cannot be removed by the user (e.g. default lights) */
  locked?: boolean;
  /** Optional GLSL injection hooks for custom shader code */
  customInject?: Record<string, string>;
  /** Child node IDs (for hierarchical scene trees) */
  children?: string[];
}

/**
 * SceneContext — shared context passed to schema render functions
 * Contains everything a toDeckGlLayers/toDeckGlLights callback needs
 * to produce deck.gl objects.
 */
export interface SceneContext {
  /** Map data from the generation pipeline (buildings GeoJSON, roads, etc.) */
  mapData?: unknown;
  /** Geographic center of the scene [lng, lat] */
  center?: [number, number];
  /** Current sun direction in Y-up convention [East, Up, North] from SunCalculationService.
   *  Consumers must swap Y↔Z for Z-up deck.gl common space. */
  getSunDirection?: () => [number, number, number];
  /** Current sun elevation in degrees (for light color computation) */
  sunElevation?: number;

  /** Pre-converted GeoJSON data for mesh layers */
  geoJsonData?: {
    buildings?: FeatureCollection;
    roads?: FeatureCollection;
    parks?: FeatureCollection;
    river?: FeatureCollection;
    seaPolygon?: FeatureCollection;
  };
  /** Currently selected building ID (for dimming non-selected buildings) */
  selectedBuildingId?: string | null;
  /** Currently hovered building ID (for hover highlight outline) */
  hoveredBuildingId?: string | null;
  /** Called when a building is clicked — owns select/deselect + flyTo logic */
  onBuildingClick?: (buildingId: string, feature: unknown) => void;
  /** Called when a building is hovered — owns hover state + cursor updates */
  onBuildingHover?: (buildingId: string | null) => void;
  /** When true, scanner mode is active — lights and shadows must be suppressed */
  scannerActive?: boolean;
  /** When false, all layers should set shadowEnabled: false to suppress shadows */
  shadowsEnabled?: boolean;
  /** Active building filters — consumed by building-mesh layer via DataFilterExtension (GPU) */
  buildingFilters?: import('../../Infrastructure/Adapters/applyBuildingFilters').BuildingFiltersState;
}

/**
 * CssEffect — a CSS-based post-processing effect rendered as an overlay
 * on top of the map. Each effect produces a React.CSSProperties object
 * along with a unique key for rendering order.
 */
export interface CssEffect {
  key: string;
  style: React.CSSProperties;
}
