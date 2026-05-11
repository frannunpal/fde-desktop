import { describe, it, expect } from 'vitest';
import {
  DRAW_INFLATE_AMOUNT,
  MIN_DRAG_DISTANCE,
  TENSOR_LINE_DIAMETER,
  TENSOR_SPAWN_SCALE,
  DEFAULT_STREAMLINE_PARAMS,
  DEFAULT_WATER_PARAMS,
  DEFAULT_ROAD_PARAMS,
  DEFAULT_BUILDING_PARAMS,
  ZOOM_LIMITS,
  DEFAULT_WORLD_DIMENSIONS,
  GENERATION_PHASES,
  DEBUG_THEME,
} from './index';
import { DEFAULT_ROAD_WIDTHS } from './roadWidths';
import { DEFAULT_Z_LEVELS } from './zLevels';
import { DEFAULT_MATERIAL_PROPS } from './materialDefaults';

// ─── Numeric constants ────────────────────────────────────────────────────────

describe('Numeric constants', () => {
  it('DRAW_INFLATE_AMOUNT should be > 1 (extends beyond bounds)', () => {
    expect(DRAW_INFLATE_AMOUNT).toBeGreaterThan(1);
  });

  it('MIN_DRAG_DISTANCE should be positive', () => {
    expect(MIN_DRAG_DISTANCE).toBeGreaterThan(0);
  });

  it('TENSOR_LINE_DIAMETER should be a positive number', () => {
    expect(TENSOR_LINE_DIAMETER).toBeGreaterThan(0);
  });

  it('TENSOR_SPAWN_SCALE should be between 0 and 1', () => {
    expect(TENSOR_SPAWN_SCALE).toBeGreaterThan(0);
    expect(TENSOR_SPAWN_SCALE).toBeLessThanOrEqual(1);
  });
});

// ─── Streamline params ────────────────────────────────────────────────────────

describe('DEFAULT_STREAMLINE_PARAMS', () => {
  it('should have dsep > dtest > dstep', () => {
    expect(DEFAULT_STREAMLINE_PARAMS.dsep).toBeGreaterThan(DEFAULT_STREAMLINE_PARAMS.dtest);
    expect(DEFAULT_STREAMLINE_PARAMS.dtest).toBeGreaterThan(DEFAULT_STREAMLINE_PARAMS.dstep);
  });

  it('collideEarly should be in [0, 1]', () => {
    expect(DEFAULT_STREAMLINE_PARAMS.collideEarly).toBeGreaterThanOrEqual(0);
    expect(DEFAULT_STREAMLINE_PARAMS.collideEarly).toBeLessThanOrEqual(1);
  });

  it('simplifyTolerance should be positive', () => {
    expect(DEFAULT_STREAMLINE_PARAMS.simplifyTolerance).toBeGreaterThan(0);
  });

  it('seedTries should be a large positive number', () => {
    expect(DEFAULT_STREAMLINE_PARAMS.seedTries).toBeGreaterThan(10);
  });
});

// ─── Water params ─────────────────────────────────────────────────────────────

describe('DEFAULT_WATER_PARAMS', () => {
  it('coast.pathIterations should be large enough for coastline generation', () => {
    expect(DEFAULT_WATER_PARAMS.coast.pathIterations).toBeGreaterThan(100);
  });

  it('river.bankSize should be positive', () => {
    expect(DEFAULT_WATER_PARAMS.river.bankSize).toBeGreaterThan(0);
  });

  it('river.size should be less than river.bankSize', () => {
    expect(DEFAULT_WATER_PARAMS.river.size).toBeLessThan(DEFAULT_WATER_PARAMS.river.bankSize);
  });
});

// ─── Road params ──────────────────────────────────────────────────────────────

describe('DEFAULT_ROAD_PARAMS', () => {
  it('should have correct hierarchy: main dsep > major dsep > minor dsep', () => {
    expect(DEFAULT_ROAD_PARAMS.main.dsep).toBeGreaterThan(DEFAULT_ROAD_PARAMS.major.dsep);
    expect(DEFAULT_ROAD_PARAMS.major.dsep).toBeGreaterThan(DEFAULT_ROAD_PARAMS.minor.dsep);
  });

  it('all road types should have dlookahead >= dsep', () => {
    for (const roadType of ['main', 'major', 'minor'] as const) {
      expect(DEFAULT_ROAD_PARAMS[roadType].dlookahead).toBeGreaterThanOrEqual(
        DEFAULT_ROAD_PARAMS[roadType].dsep,
      );
    }
  });
});

// ─── Building params ──────────────────────────────────────────────────────────

describe('DEFAULT_BUILDING_PARAMS', () => {
  it('maxLength should be positive', () => {
    expect(DEFAULT_BUILDING_PARAMS.maxLength).toBeGreaterThan(0);
  });

  it('minArea should be positive', () => {
    expect(DEFAULT_BUILDING_PARAMS.minArea).toBeGreaterThan(0);
  });

  it('shrinkSpacing should be positive', () => {
    expect(DEFAULT_BUILDING_PARAMS.shrinkSpacing).toBeGreaterThan(0);
  });

  it('chanceNoDivide should be in [0, 1]', () => {
    expect(DEFAULT_BUILDING_PARAMS.chanceNoDivide).toBeGreaterThanOrEqual(0);
    expect(DEFAULT_BUILDING_PARAMS.chanceNoDivide).toBeLessThanOrEqual(1);
  });
});

// ─── Zoom limits ──────────────────────────────────────────────────────────────

describe('ZOOM_LIMITS', () => {
  it('min should be less than max', () => {
    expect(ZOOM_LIMITS.min).toBeLessThan(ZOOM_LIMITS.max);
  });

  it('min should be positive', () => {
    expect(ZOOM_LIMITS.min).toBeGreaterThan(0);
  });
});

// ─── World dimensions ─────────────────────────────────────────────────────────

describe('DEFAULT_WORLD_DIMENSIONS', () => {
  it('should have positive width and height', () => {
    expect(DEFAULT_WORLD_DIMENSIONS.width).toBeGreaterThan(0);
    expect(DEFAULT_WORLD_DIMENSIONS.height).toBeGreaterThan(0);
  });

  it('width should be greater than height (landscape)', () => {
    expect(DEFAULT_WORLD_DIMENSIONS.width).toBeGreaterThan(DEFAULT_WORLD_DIMENSIONS.height);
  });
});

// ─── Generation phases ────────────────────────────────────────────────────────

describe('GENERATION_PHASES', () => {
  const phases = Object.keys(GENERATION_PHASES) as (keyof typeof GENERATION_PHASES)[];

  it('should include all expected phases', () => {
    const expected = [
      'initializing',
      'tensor-field',
      'coastline',
      'river',
      'main-roads',
      'major-roads',
      'big-parks',
      'minor-roads',
      'small-parks',
      'intersections',
      'blocks',
      'shrink',
      'divide',
      'buildings',
      'attributes',
      'complete',
    ];
    for (const phase of expected) {
      expect(phases).toContain(phase);
    }
  });

  it('all weights should be in [0, 1]', () => {
    for (const phase of phases) {
      const { weight } = GENERATION_PHASES[phase];
      expect(weight).toBeGreaterThanOrEqual(0);
      expect(weight).toBeLessThanOrEqual(1);
    }
  });

  it('weights should be monotonically non-decreasing', () => {
    const weights = phases.map(p => GENERATION_PHASES[p].weight);
    for (let i = 1; i < weights.length; i++) {
      expect(weights[i]).toBeGreaterThanOrEqual(weights[i - 1]);
    }
  });

  it('complete phase should have weight 1.0', () => {
    expect(GENERATION_PHASES.complete.weight).toBe(1.0);
  });

  it('initializing phase should have weight 0.0', () => {
    expect(GENERATION_PHASES.initializing.weight).toBe(0.0);
  });

  it('all phases should have non-empty label strings', () => {
    for (const phase of phases) {
      expect(GENERATION_PHASES[phase].label.length).toBeGreaterThan(0);
    }
  });
});

// ─── Road widths ──────────────────────────────────────────────────────────────

describe('DEFAULT_ROAD_WIDTHS', () => {
  it('main road should be wider than major', () => {
    expect(DEFAULT_ROAD_WIDTHS.main).toBeGreaterThan(DEFAULT_ROAD_WIDTHS.major);
  });

  it('major road should be wider than minor', () => {
    expect(DEFAULT_ROAD_WIDTHS.major).toBeGreaterThan(DEFAULT_ROAD_WIDTHS.minor);
  });

  it('all widths should be positive', () => {
    expect(DEFAULT_ROAD_WIDTHS.main).toBeGreaterThan(0);
    expect(DEFAULT_ROAD_WIDTHS.major).toBeGreaterThan(0);
    expect(DEFAULT_ROAD_WIDTHS.minor).toBeGreaterThan(0);
  });
});

// ─── Z levels ─────────────────────────────────────────────────────────────────

describe('DEFAULT_Z_LEVELS', () => {
  it('ground should be 0', () => {
    expect(DEFAULT_Z_LEVELS.ground).toBe(0);
  });

  it('should have strict ordering: ground < parks < sea < river < minor < major < main < buildings', () => {
    expect(DEFAULT_Z_LEVELS.ground).toBeLessThan(DEFAULT_Z_LEVELS.parks);
    expect(DEFAULT_Z_LEVELS.parks).toBeLessThan(DEFAULT_Z_LEVELS.sea);
    expect(DEFAULT_Z_LEVELS.sea).toBeLessThan(DEFAULT_Z_LEVELS.river);
    expect(DEFAULT_Z_LEVELS.river).toBeLessThan(DEFAULT_Z_LEVELS.minorRoads);
    expect(DEFAULT_Z_LEVELS.minorRoads).toBeLessThan(DEFAULT_Z_LEVELS.majorRoads);
    expect(DEFAULT_Z_LEVELS.majorRoads).toBeLessThan(DEFAULT_Z_LEVELS.mainRoads);
    expect(DEFAULT_Z_LEVELS.mainRoads).toBeLessThan(DEFAULT_Z_LEVELS.buildingsOffset);
  });
});

// ─── Material properties ──────────────────────────────────────────────────────

describe('DEFAULT_MATERIAL_PROPS', () => {
  it('all roughness values should be in [0, 1]', () => {
    const roughnessKeys = Object.keys(DEFAULT_MATERIAL_PROPS).filter(k => k.includes('Roughness'));
    for (const key of roughnessKeys) {
      const val = DEFAULT_MATERIAL_PROPS[key as keyof typeof DEFAULT_MATERIAL_PROPS];
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(1);
    }
  });

  it('all metalness values should be in [0, 1]', () => {
    const metalnessKeys = Object.keys(DEFAULT_MATERIAL_PROPS).filter(k => k.includes('Metalness'));
    for (const key of metalnessKeys) {
      const val = DEFAULT_MATERIAL_PROPS[key as keyof typeof DEFAULT_MATERIAL_PROPS];
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(1);
    }
  });

  it('road roughness should be high (asphalt is rough)', () => {
    expect(DEFAULT_MATERIAL_PROPS.roadRoughness).toBeGreaterThan(0.8);
  });
});

// ─── Debug theme ──────────────────────────────────────────────────────────────

describe('DEBUG_THEME', () => {
  it('should have a background color string', () => {
    expect(typeof DEBUG_THEME.bgColour).toBe('string');
    expect(DEBUG_THEME.bgColour.length).toBeGreaterThan(0);
  });

  it('tensorLineWidth should be positive', () => {
    expect(DEBUG_THEME.tensorLineWidth).toBeGreaterThan(0);
  });

  it('centreSize should be a visible size (> 0)', () => {
    expect(DEBUG_THEME.centreSize).toBeGreaterThan(0);
  });
});
