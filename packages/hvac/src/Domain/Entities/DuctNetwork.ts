/**
 * DuctNetwork — the fixed duct graph for the 3-story building.
 *
 * Topology (Y-up, ground floor ceiling at ~3.5m):
 *
 *   Supply side (AHU → grills):
 *     unit (0, 1, 0) → riser → supply-junc-{0,1,2} (x=0, z=0)
 *       each supply-junc-i → dist-s-i (x=9, z=0)
 *         dist-s-i → grill-s-i-0 (z=-3) | grill-s-i-1 (z=+3)
 *
 *   Return side (grills → AHU):
 *     grill-r-i-0/1 (x=-9, z=-3/+3 from ret riser plane) → dist-r-i (x=-9, z=2)
 *       dist-r-i → ret-junc-i (x=0, z=2) → riser down → unit
 *
 *   Floor i ceiling Y = (i+1) * floorHeight - 0.5
 */
import { BUILDING_PLAN } from './BuildingPlan';
import type { DuctNode, DuctNodeType } from './DuctNode';
import type { DuctSegment } from './DuctSegment';
import type { Vector3Like } from './Vector3Like';

const FLOORS = BUILDING_PLAN.floorCount; // 3

function ceilingY(floor: number): number {
  return (floor + 1) * BUILDING_PLAN.floorHeight - 0.5; // 3.5, 7.5, 11.5
}

function dist(a: Vector3Like, b: Vector3Like): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export interface DuctNetwork {
  nodes: Record<string, DuctNode>;
  segments: DuctSegment[];
  getNode: (id: string) => DuctNode | undefined;
  getUnitNode: () => DuctNode;
  getOutgoingSegments: (nodeId: string) => DuctSegment[];
  getIncomingSegments: (nodeId: string) => DuctSegment[];
  /** Supply grill ids, e.g. ['grill-s-0-0', ...]. */
  supplyGrillIds: string[];
  /** Return grill ids. */
  returnGrillIds: string[];
  /** Precomputed floor → supply grill ids. */
  supplyGrillsByFloor: string[][];
  /** Precomputed floor → return grill ids. */
  returnGrillsByFloor: string[][];
  /** Floor index for a grill id ('grill-s-2-1' → 2). */
  floorOfGrill: (grillId: string) => number;
}

interface NodeSpec {
  id: string;
  pos: Vector3Like;
  type: DuctNodeType;
  floor?: number;
  isSupply: boolean;
}

interface SegmentSpec {
  id: string;
  from: string;
  to: string;
  maxFlow: number;
}

const BUILDING_HEIGHT = FLOORS * BUILDING_PLAN.floorHeight; // 3 × 4 = 12
/** AHU sits ON the roof (rooftop unit), just above the top slab. */
const UNIT_Y = BUILDING_HEIGHT + 1; // 13

function buildNodeSpecs(): NodeSpec[] {
  const specs: NodeSpec[] = [
    // Rooftop AHU: a box above the building, not a circle at the base.
    { id: 'unit', pos: { x: 0, y: UNIT_Y, z: 0 }, type: 'unit', isSupply: true },
  ];

  for (let i = 0; i < FLOORS; i++) {
    const y = ceilingY(i);
    // Supply riser junctions
    specs.push({
      id: `supply-junc-${i}`,
      pos: { x: 0, y, z: 0 },
      type: 'junction',
      floor: i,
      isSupply: true,
    });
    // Supply distribution
    specs.push({
      id: `dist-s-${i}`,
      pos: { x: 9, y, z: 0 },
      type: 'junction',
      floor: i,
      isSupply: true,
    });
    // Supply grills
    specs.push(
      {
        id: `grill-s-${i}-0`,
        pos: { x: 9, y, z: -3 },
        type: 'grill',
        floor: i,
        isSupply: true,
      },
      {
        id: `grill-s-${i}-1`,
        pos: { x: 9, y, z: 3 },
        type: 'grill',
        floor: i,
        isSupply: true,
      },
    );
    // Return riser junctions
    specs.push({
      id: `ret-junc-${i}`,
      pos: { x: 0, y, z: 2 },
      type: 'junction',
      floor: i,
      isSupply: false,
    });
    // Return distribution
    specs.push({
      id: `dist-r-${i}`,
      pos: { x: -9, y, z: 2 },
      type: 'junction',
      floor: i,
      isSupply: false,
    });
    // Return grills
    specs.push(
      {
        id: `grill-r-${i}-0`,
        pos: { x: -9, y, z: -1 },
        type: 'grill',
        floor: i,
        isSupply: false,
      },
      {
        id: `grill-r-${i}-1`,
        pos: { x: -9, y, z: 5 },
        type: 'grill',
        floor: i,
        isSupply: false,
      },
    );
  }
  return specs;
}

function buildSegmentSpecs(): SegmentSpec[] {
  const specs: SegmentSpec[] = [];
  // Supply riser: unit → supply-junc-0 → supply-junc-1 → supply-junc-2
  specs.push({ id: 'seg-unit-to-sj0', from: 'unit', to: 'supply-junc-0', maxFlow: 10 });
  for (let i = 0; i < FLOORS - 1; i++) {
    specs.push({
      id: `seg-sj${i}-to-sj${i + 1}`,
      from: `supply-junc-${i}`,
      to: `supply-junc-${i + 1}`,
      maxFlow: 10,
    });
  }
  // Branch per floor
  for (let i = 0; i < FLOORS; i++) {
    specs.push({
      id: `seg-sj${i}-to-ds${i}`,
      from: `supply-junc-${i}`,
      to: `dist-s-${i}`,
      maxFlow: 4,
    });
    specs.push(
      { id: `seg-ds${i}-to-gs${i}-0`, from: `dist-s-${i}`, to: `grill-s-${i}-0`, maxFlow: 2 },
      { id: `seg-ds${i}-to-gs${i}-1`, from: `dist-s-${i}`, to: `grill-s-${i}-1`, maxFlow: 2 },
    );
  }
  // Return branches
  for (let i = 0; i < FLOORS; i++) {
    specs.push(
      { id: `seg-gr${i}-0-to-dr${i}`, from: `grill-r-${i}-0`, to: `dist-r-${i}`, maxFlow: 2 },
      { id: `seg-gr${i}-1-to-dr${i}`, from: `grill-r-${i}-1`, to: `dist-r-${i}`, maxFlow: 2 },
    );
    specs.push({
      id: `seg-dr${i}-to-rj${i}`,
      from: `dist-r-${i}`,
      to: `ret-junc-${i}`,
      maxFlow: 4,
    });
  }
  // Return riser down: ret-junc-2 → ret-junc-1 → ret-junc-0 → unit
  for (let i = FLOORS - 1; i > 0; i--) {
    specs.push({
      id: `seg-rj${i}-to-rj${i - 1}`,
      from: `ret-junc-${i}`,
      to: `ret-junc-${i - 1}`,
      maxFlow: 10,
    });
  }
  specs.push({ id: 'seg-rj0-to-unit', from: 'ret-junc-0', to: 'unit', maxFlow: 10 });
  return specs;
}

/** Create a fresh network instance (internal). */
function createDuctNetwork(): DuctNetwork {
  const nodeSpecs = buildNodeSpecs();
  const segmentSpecs = buildSegmentSpecs();

  const nodes: Record<string, DuctNode> = {};
  for (const spec of nodeSpecs) {
    nodes[spec.id] = {
      id: spec.id,
      position: { ...spec.pos },
      type: spec.type,
      floor: spec.floor,
      isSupply: spec.isSupply,
    };
  }

  const segments: DuctSegment[] = segmentSpecs.map(spec => {
    const from = nodes[spec.from];
    const to = nodes[spec.to];
    if (!from || !to) {
      throw new Error(`DuctNetwork: segment ${spec.id} references missing node`);
    }
    return {
      id: spec.id,
      from: spec.from,
      to: spec.to,
      length: dist(from.position, to.position),
      maxFlow: spec.maxFlow,
    };
  });

  const outgoingCache = new Map<string, DuctSegment[]>();
  const incomingCache = new Map<string, DuctSegment[]>();
  for (const seg of segments) {
    const out = outgoingCache.get(seg.from) ?? [];
    out.push(seg);
    outgoingCache.set(seg.from, out);
    const inc = incomingCache.get(seg.to) ?? [];
    inc.push(seg);
    incomingCache.set(seg.to, inc);
  }

  const supplyGrillIds = nodeSpecs
    .filter(s => s.type === 'grill' && s.isSupply)
    .map(s => s.id);
  const returnGrillIds = nodeSpecs
    .filter(s => s.type === 'grill' && !s.isSupply)
    .map(s => s.id);

  const floorOfGrill = (grillId: string): number => {
    // grill-s-{floor}-{n} | grill-r-{floor}-{n}
    return Number(grillId.split('-')[2]);
  };

  /** Precomputed floor→supply-grill-id map (avoids per-frame scans/splits). */
  const supplyGrillsByFloor: string[][] = nodeSpecs
    .filter(s => s.type === 'grill' && s.isSupply)
    .reduce<string[][]>((acc, s) => {
      const floor = floorOfGrill(s.id);
      (acc[floor] ??= []).push(s.id);
      return acc;
    }, []);

  /** Precomputed floor→return-grill-id map. */
  const returnGrillsByFloor: string[][] = nodeSpecs
    .filter(s => s.type === 'grill' && !s.isSupply)
    .reduce<string[][]>((acc, s) => {
      const floor = floorOfGrill(s.id);
      (acc[floor] ??= []).push(s.id);
      return acc;
    }, []);

  return {
    nodes,
    segments,
    getNode: id => nodes[id],
    getUnitNode: () => nodes.unit!,
    getOutgoingSegments: nodeId => outgoingCache.get(nodeId) ?? [],
    getIncomingSegments: nodeId => incomingCache.get(nodeId) ?? [],
    supplyGrillIds,
    returnGrillIds,
    supplyGrillsByFloor,
    returnGrillsByFloor,
    floorOfGrill,
  };
}

/** Singleton network — topology never changes (memoized). */
let cachedNetwork: DuctNetwork | undefined;
export function buildDuctNetwork(): DuctNetwork {
  if (cachedNetwork) return cachedNetwork;
  cachedNetwork = createDuctNetwork();
  return cachedNetwork;
}

export const DUCT_NETWORK: DuctNetwork = buildDuctNetwork();