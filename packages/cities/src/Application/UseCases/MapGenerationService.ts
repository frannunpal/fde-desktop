/**
 * MapGenerationService - Orchestrates city generation
 *
 * Main service that coordinates all generation components:
 * - TensorField
 * - WaterGenerator (coastline, river)
 * - StreamlineGenerator (roads)
 * - Graph (intersections)
 * - PolygonFinder (blocks)
 * - AttributeGenerator (building attributes)
 *
 * @see ACTION_PLAN.md - Fase 6
 */

import { Vector2 } from 'three';

import {
  TensorField,
  DEFAULT_NOISE_PARAMS,
  WaterGenerator,
  StreamlineGenerator,
  Graph,
  PolygonFinder,
  ParkGenerator,
  type WaterParams,
  type StreamlineParams,
  type PolygonParams,
  type ParkConfig,
} from '../../Domain/Geometry';
import { DRAW_INFLATE_AMOUNT } from '../../Shared/Constants';
import { createBuilding } from '../../Domain/Entities';
import type { Building } from '../../Domain/Entities';
import {
  generateBuildingParts,
  hashBuildingSeed,
} from '../../Domain/Geometry/BuildingGeometryGenerator';
import { SeededRandom, murmurHash3 } from './SeededRandom';
import { AttributeRegistry, PREDEFINED_SCHEMAS } from './AttributeGenerator';
import { RegionalStyleService } from './RegionalStyleService';
import { yieldToMain } from './yield';
import { RK4Integrator } from '../../Domain/Geometry/Integrator';
import type {
  GenerationParams,
  GenerationResult,
  GeneratedRoads,
  ProgressCallback,
  GenerationPhase,
  IMapGenerator,
} from '../Ports/IMapGenerator';

/**
 * Default streamline parameters for different road types
 */
const DEFAULT_STREAMLINE_PARAMS: StreamlineParams = {
  dsep: 20,
  dtest: 15,
  dstep: 1,
  dcirclejoin: 5,
  dlookahead: 40,
  joinangle: 0.1,
  pathIterations: 1000,
  seedTries: 300,
  simplifyTolerance: 0.5,
  collideEarly: 0,
};

const DEFAULT_MAIN_ROAD_PARAMS: Partial<StreamlineParams> = {
  dsep: 400,
  dtest: 200,
  dlookahead: 500,
};

const DEFAULT_MAJOR_ROAD_PARAMS: Partial<StreamlineParams> = {
  dsep: 100,
  dtest: 30,
  dlookahead: 200,
};

const DEFAULT_MINOR_ROAD_PARAMS: Partial<StreamlineParams> = {
  dsep: 20,
  dtest: 15,
  dlookahead: 40,
};

const DEFAULT_BUILDING_PARAMS: PolygonParams = {
  maxLength: 20,
  minArea: 50,
  shrinkSpacing: 4,
  chanceNoDivide: 0.05,
  maxDivisions: 4,
};

/**
 * Main orchestrator for city generation
 */
export class MapGenerationService implements IMapGenerator {
  private tensorField: TensorField | null = null;
  private attributeRegistry: AttributeRegistry;
  private regionalStyleService: RegionalStyleService;

  constructor(attributeRegistry?: AttributeRegistry) {
    this.attributeRegistry = attributeRegistry ?? new AttributeRegistry(PREDEFINED_SCHEMAS);
    this.regionalStyleService = new RegionalStyleService();
  }

  /**
   * Generate a complete city
   */
  async generate(
    params: GenerationParams,
    onProgress?: ProgressCallback,
  ): Promise<GenerationResult> {
    const { signal } = params;
    const rng = new SeededRandom(params.seed);
    const progress = this.createProgressTracker(onProgress);

    // Helper to check for cancellation
    const checkCancelled = () => {
      if (signal?.aborted) {
        throw new DOMException('Generation cancelled', 'AbortError');
      }
    };

    // Phase: Initializing
    progress('initializing', 0);
    checkCancelled();

    // Calculate path iterations dynamically
    const maxDim = Math.max(params.width, params.height);
    const pathIterations = Math.ceil((1.5 * maxDim) / DEFAULT_STREAMLINE_PARAMS.dstep);

    // Apply inflate for edge coverage
    const inflatedWidth = params.width * DRAW_INFLATE_AMOUNT;
    const inflatedHeight = params.height * DRAW_INFLATE_AMOUNT;
    const origin = new Vector2(
      -((inflatedWidth - params.width) / 2),
      -((inflatedHeight - params.height) / 2),
    );

    // Phase: Tensor field

    progress('tensor-field', 0.1);

    this.tensorField = new TensorField(DEFAULT_NOISE_PARAMS, rng.next.bind(rng));

    this.addTensorFields(this.tensorField, params, rng);

    // Create integrator (RK4 is more accurate for curved tensor fields)
    const integrator = new RK4Integrator(this.tensorField, {
      dstep: DEFAULT_STREAMLINE_PARAMS.dstep,
    });

    // Phase: Coastline
    progress('coastline', 0.2);

    const coastParams = this.getWaterParams(params, pathIterations, true);

    const waterGen = new WaterGenerator(
      integrator,
      origin,
      new Vector2(inflatedWidth, inflatedHeight),
      coastParams,
      this.tensorField,
      rng.next.bind(rng), // Pass PRNG for determinism
    );

    if (params.coastline?.enabled !== false) {
      waterGen.createCoast();
    }

    // Phase: River
    progress('river', 0.25);

    // Create river if enabled (default: true for coastal cities, false for landlocked)
    const shouldCreateRiver = params.river?.enabled ?? params.coastline?.enabled !== false;
    if (shouldCreateRiver) {
      waterGen.createRiver();
    }

    // Phase: Main roads
    progress('main-roads', 0.4);

    const mainParams = this.getStreamlineParams(
      { ...DEFAULT_MAIN_ROAD_PARAMS, ...params.roads?.main },
      pathIterations,
    );

    const mainRoads = new StreamlineGenerator(
      integrator,
      origin,
      new Vector2(inflatedWidth, inflatedHeight),
      mainParams,
      rng.next.bind(rng), // Pass PRNG for determinism
    );

    await mainRoads.createAllStreamlines();

    await yieldToMain();
    checkCancelled();

    // Phase: Major roads
    progress('major-roads', 0.5);

    const majorParams = this.getStreamlineParams(
      { ...DEFAULT_MAJOR_ROAD_PARAMS, ...params.roads?.major },
      pathIterations,
    );

    const majorRoads = new StreamlineGenerator(
      integrator,
      origin,
      new Vector2(inflatedWidth, inflatedHeight),
      majorParams,
      rng.next.bind(rng), // Pass PRNG for determinism
    );

    majorRoads.addExistingStreamlines(mainRoads);

    await majorRoads.createAllStreamlines();

    await yieldToMain();
    checkCancelled();

    // Define building params early, clamped to safe ranges.
    // shrinkSpacing >= 20 causes negative-buffer polygons to vanish entirely.
    // maxLength < 5 causes recursiveWalk to reject all valid blocks.
    // maxDivisions limits recursive subdivision depth to prevent memory issues.
    const rawBuildings = { ...DEFAULT_BUILDING_PARAMS, ...params.buildings };
    const buildingParams: PolygonParams = {
      ...rawBuildings,
      maxLength: Math.max(5, rawBuildings.maxLength ?? 20),
      minArea: Math.max(5, rawBuildings.minArea ?? 50),
      shrinkSpacing: Math.min(20, Math.max(0.5, rawBuildings.shrinkSpacing ?? 4)),
      chanceNoDivide: Math.min(1, Math.max(0, rawBuildings.chanceNoDivide ?? 0.05)),
      maxDivisions: Math.min(10, Math.max(1, rawBuildings.maxDivisions ?? 4)),
    };

    // Prepare park generator
    const parkConfig: ParkConfig = {
      enabled: params.parks?.enabled ?? true,
      numBigParks: params.parks?.numBigParks ?? 3,
      numSmallParks: params.parks?.numSmallParks ?? 0,
      clusterBigParks: params.parks?.clusterBigParks ?? false,
      minParkArea: params.parks?.minParkArea ?? 50,
    };

    const parkGenerator = new ParkGenerator(this.tensorField, rng.next.bind(rng), parkConfig);

    // Phase: Big Parks (before minor roads)
    // Generate parks from main+major road polygons
    if (parkConfig.enabled && parkConfig.numBigParks > 0) {
      progress('big-parks' as GenerationPhase, 0.55);

      // Get early polygons from main + major roads for big parks
      const earlyStreamlines = [
        ...mainRoads.allStreamlinesSimple,
        ...majorRoads.allStreamlinesSimple,
      ];
      const earlyGraph = new Graph(earlyStreamlines, DEFAULT_STREAMLINE_PARAMS.dstep, false);

      const earlyPolygonFinder = new PolygonFinder(
        earlyGraph.nodes,
        { ...buildingParams, minArea: parkConfig.minParkArea },
        this.tensorField,
        rng.next.bind(rng),
      );
      earlyPolygonFinder.findPolygons();

      parkGenerator.generateBigParks(
        earlyPolygonFinder.polygons,
        waterGen.seaPolygon,
        waterGen.riverPolygon,
      );

      await yieldToMain();
      checkCancelled();
    }

    // Phase: Minor roads
    progress('minor-roads', 0.6);

    const minorParams = this.getStreamlineParams(
      { ...DEFAULT_MINOR_ROAD_PARAMS, ...params.roads?.minor },
      pathIterations,
    );

    const minorRoads = new StreamlineGenerator(
      integrator,
      origin,
      new Vector2(inflatedWidth, inflatedHeight),
      minorParams,
      rng.next.bind(rng), // Pass PRNG for determinism
    );

    minorRoads.addExistingStreamlines(mainRoads);
    minorRoads.addExistingStreamlines(majorRoads);
    await minorRoads.createAllStreamlines();

    // Combine all streamlines
    const allStreamlines = [
      ...mainRoads.allStreamlinesSimple,
      ...majorRoads.allStreamlinesSimple,
      ...minorRoads.allStreamlinesSimple,
    ];

    // Phase: Intersections
    progress('intersections', 0.65);
    const graph = new Graph(allStreamlines, DEFAULT_STREAMLINE_PARAMS.dstep, true);

    // Phase: Small Parks (after minor roads, before blocks)
    if (parkConfig.enabled && parkConfig.numSmallParks > 0) {
      progress('small-parks' as GenerationPhase, 0.68);

      // Get polygons from all roads for small parks
      const parkGraph = new Graph(allStreamlines, DEFAULT_STREAMLINE_PARAMS.dstep, false);
      const parkPolygonFinder = new PolygonFinder(
        parkGraph.nodes,
        { ...buildingParams, minArea: parkConfig.minParkArea / 4 }, // Smaller min area for small parks
        this.tensorField,
        rng.next.bind(rng),
      );
      parkPolygonFinder.findPolygons();

      parkGenerator.generateSmallParks(
        parkPolygonFinder.polygons,
        waterGen.seaPolygon,
        waterGen.riverPolygon,
      );

      await yieldToMain();
      checkCancelled();
    }

    // Phase: Blocks
    progress('blocks', 0.7);
    const polygonFinder = new PolygonFinder(
      graph.nodes,
      buildingParams,
      this.tensorField,
      rng.next.bind(rng),
    );
    polygonFinder.findPolygons();

    // Phase: Shrink
    progress('shrink', 0.75);
    await polygonFinder.shrink();
    await yieldToMain();
    checkCancelled();

    // Phase: Divide
    progress('divide', 0.8);
    await polygonFinder.divide();
    await yieldToMain();
    checkCancelled();

    // Phase: Buildings
    progress('buildings', 0.85);
    const buildingFootprints = polygonFinder.polygons;

    // Assign regional profiles
    const assignments = this.regionalStyleService.assignProfiles(buildingFootprints, rng, {
      width: params.width,
      height: params.height,
    });

    // Phase: Attributes
    progress('attributes', 0.95);

    /** Compute centroid of a footprint polygon */
    const getCentroid = (fp: Vector2[]): Vector2 => {
      if (fp.length === 0) return new Vector2(0, 0);
      const sum = fp.reduce((a, b) => a.clone().add(b), new Vector2(0, 0));
      return sum.divideScalar(fp.length);
    };

    /** Compute downtown scaling factor based on distance from city center */
    const computeDowntownFactor = (centroid: Vector2): number => {
      const centerX = params.width / 2;
      const centerY = params.height / 2;
      const maxDist = Math.max(params.width, params.height) * 0.6;
      const dist = centroid.distanceTo(new Vector2(centerX, centerY));
      return Math.max(0.3, Math.min(1, 1 - dist / maxDist));
    };

    const buildings: Building[] = assignments.map((assignment, index) => {
      const { height, roofType } = this.regionalStyleService.applyProfile(assignment.profile, rng);
      const buildingId = `${params.seed}-${index}`;

      // Apply downtown scaling (taller buildings closer to center)
      let finalHeight = height;
      if (assignment.profile.downtownScaling) {
        const centroid = getCentroid(assignment.footprint);
        const factor = computeDowntownFactor(centroid);
        finalHeight = Math.max(height * factor, assignment.profile.height.min);
      }

      const attributes = this.attributeRegistry.generate(
        buildingId,
        params.seed,
        assignment.profile.id,
        assignment.profile,
      );

      // Compute building seed from footprint centroid + city seed + profile
      const centroid = getCentroid(assignment.footprint);
      const buildingSeed = hashBuildingSeed(
        centroid.x,
        centroid.y,
        typeof params.seed === 'string' ? murmurHash3(params.seed) : params.seed,
        assignment.profile.id,
      );

      // Generate procedural detailing parts from the final (scaled) height
      const parts = generateBuildingParts(assignment.footprint, finalHeight, buildingSeed);

      return createBuilding(
        buildingId,
        assignment.footprint,
        finalHeight,
        roofType,
        attributes,
        parts,
        buildingSeed,
      );
    });

    // Phase: Complete
    progress('complete', 1.0);

    // Build result
    const roads = this.transformRoads(mainRoads, majorRoads, minorRoads);

    const result: GenerationResult = {
      map2D: {
        roads,
        coastline: waterGen.coastline,
        seaPolygon: waterGen.seaPolygon,
        riverPolygon: waterGen.riverPolygon,
        coastlineRoads: waterGen.allStreamlinesSimple,
        secondaryRiver: waterGen.riverSecondaryRoad,
        parks: parkGenerator.parks,
      },
      buildings,
    };

    return result;
  }

  /**
   * Get the tensor field for debug view
   */
  getTensorField(): TensorField | null {
    return this.tensorField;
  }

  /**
   * Add tensor fields based on params or defaults
   */
  private addTensorFields(
    tensorField: TensorField,
    params: GenerationParams,
    rng: SeededRandom,
  ): void {
    if (params.tensorFields && params.tensorFields.length > 0) {
      // Use custom fields
      for (const config of params.tensorFields) {
        const centre = new Vector2(config.centre.x, config.centre.y);
        if (config.type === 'grid') {
          tensorField.addGrid(centre, config.size, config.decay, config.theta ?? 0);
        } else {
          tensorField.addRadial(centre, config.size, config.decay);
        }
      }
    } else {
      // Default: 4 grids + 1 radial
      this.addDefaultFields(tensorField, params.width, params.height, rng);
    }
  }

  /**
   * Add default tensor fields (4 grids + 1 radial)
   */
  private addDefaultFields(
    tensorField: TensorField,
    width: number,
    height: number,
    rng: SeededRandom,
  ): void {
    const scale = 0.7;
    const size = { x: width * scale, y: height * scale };
    const offset = {
      x: (width * (1 - scale)) / 2,
      y: (height * (1 - scale)) / 2,
    };

    // 4 Grid fields
    const gridPositions = [
      { x: offset.x, y: offset.y },
      { x: offset.x + size.x, y: offset.y },
      { x: offset.x, y: offset.y + size.y },
      { x: offset.x + size.x, y: offset.y + size.y },
    ];

    for (const pos of gridPositions) {
      tensorField.addGrid(
        new Vector2(pos.x, pos.y),
        Math.min(size.x, size.y),
        -10 + rng.next() * 20,
        rng.next() * Math.PI,
      );
    }

    // 1 Radial field at center
    tensorField.addRadial(
      new Vector2(
        width / 2 + (rng.next() - 0.5) * width * 0.2,
        height / 2 + (rng.next() - 0.5) * height * 0.2,
      ),
      Math.min(width, height) * 0.5,
      -5 + rng.next() * 10,
    );
  }

  /**
   * Get water parameters
   */
  private getWaterParams(
    params: GenerationParams,
    pathIterations: number,
    _isCoast: boolean,
  ): WaterParams {
    const base: StreamlineParams = {
      ...DEFAULT_STREAMLINE_PARAMS,
      pathIterations,
    };

    return {
      ...base,
      coastNoise: {
        noiseEnabled: params.coastline?.noise?.enabled ?? true,
        noiseSize: params.coastline?.noise?.size ?? 200,
        noiseAngle: params.coastline?.noise?.angle ?? 30,
      },
      riverNoise: {
        noiseEnabled: params.river?.noise?.enabled ?? true,
        noiseSize: params.river?.noise?.size ?? 100,
        noiseAngle: params.river?.noise?.angle ?? 45,
      },
      // riverSize must be > riverBankSize (WaterGenerator uses riverSize - riverBankSize)
      riverBankSize: Math.max(0.5, params.river?.bankSize ?? 10),
      riverSize: Math.max((params.river?.bankSize ?? 10) + 1, params.river?.size ?? 5),
    };
  }

  /**
   * Get streamline parameters with overrides, clamping to safe ranges.
   *
   * Critical invariants:
   *  - dsep >= 5 (smaller values cause infinite loops in getSeed())
   *  - dtest <= dsep (StreamlineGenerator auto-corrects, but be explicit)
   *  - dlookahead >= 1
   */
  private getStreamlineParams(
    overrides: Partial<StreamlineParams>,
    pathIterations: number,
  ): StreamlineParams {
    const raw = { ...DEFAULT_STREAMLINE_PARAMS, ...overrides, pathIterations };
    const dsep = Math.max(5, raw.dsep);
    const dtest = Math.min(Math.max(1, raw.dtest), dsep);
    const dlookahead = Math.max(1, raw.dlookahead ?? dsep * 2);
    return { ...raw, dsep, dtest, dlookahead };
  }

  /**
   * Create progress tracker
   */
  private createProgressTracker(
    callback?: ProgressCallback,
  ): (phase: GenerationPhase, progress: number) => void {
    return (phase: GenerationPhase, progress: number) => {
      if (callback) {
        callback(phase, progress);
      }
    };
  }

  /**
   * Transform roads to output format
   */
  private transformRoads(
    mainRoads: StreamlineGenerator,
    majorRoads: StreamlineGenerator,
    minorRoads: StreamlineGenerator,
  ): GeneratedRoads {
    return {
      main: mainRoads.streamlinesMajor,
      major: majorRoads.streamlinesMajor,
      minor: minorRoads.allStreamlinesSimple,
    };
  }
}

// Import RK4Integrator (more accurate for curved tensor fields)
