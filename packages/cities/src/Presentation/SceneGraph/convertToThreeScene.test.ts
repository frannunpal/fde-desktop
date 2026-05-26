/**
 * convertToThreeScene integration tests
 *
 * Verifies that the scene graph builder correctly:
 *   - Tags road meshes with userData.meshType = 'road'
 *   - Tags park meshes with userData.meshType = 'park'
 *   - Tags the river mesh with userData.meshType = 'river'
 *   - Tags the sea mesh with userData.meshType = 'sea'
 *   - Returns a valid group with the expected mesh names
 *   - Rotates the group -PI/2 on X for the XZ ground plane
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { convertToThreeScene, getBuildingColorByHeight } from './convertToThreeScene';
import type { Building } from '../../Domain/Entities/Building';
import type { GeneratedMapData } from '../../Application/Ports/IMapGenerator';

// ── Fixtures ─────────────────────────────────────────────────────────────────

function makeBuilding(id: string, height = 10): Building {
  return {
    id,
    footprint: [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(10, 0),
      new THREE.Vector2(10, 10),
      new THREE.Vector2(0, 10),
    ],
    height,
    roofType: 'flat',
    attributes: {
      residents: 2,
      manager: 'Test',
      ipAddress: '0.0.0.0',
      securityLevel: 'low',
      buildingCode: 'T-001',
      neighborhoodId: 'n-0',
    },
  };
}

/** Minimal GeneratedMapData with no optional geometry */
function makeEmptyMapData(): GeneratedMapData {
  return {
    roads: { main: [], major: [], minor: [] },
    coastline: [],
    seaPolygon: [],
    riverPolygon: [],
    coastlineRoads: [],
    secondaryRiver: [],
    parks: [],
  };
}

/** Map data with a single road segment in each category */
function makeMapDataWithRoads(): GeneratedMapData {
  const seg = [new THREE.Vector2(0, 0), new THREE.Vector2(100, 0)];
  return {
    roads: { main: [seg], major: [seg], minor: [seg] },
    coastline: [],
    seaPolygon: [],
    riverPolygon: [],
    coastlineRoads: [],
    secondaryRiver: [],
    parks: [],
  };
}

function makeSquarePolygon(x: number, y: number, size: number): THREE.Vector2[] {
  return [
    new THREE.Vector2(x, y),
    new THREE.Vector2(x + size, y),
    new THREE.Vector2(x + size, y + size),
    new THREE.Vector2(x, y + size),
  ];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function collectMeshesByType(group: THREE.Group, meshType: string): THREE.Mesh[] {
  const result: THREE.Mesh[] = [];
  group.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.userData.meshType === meshType) {
      result.push(obj);
    }
  });
  return result;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('convertToThreeScene', () => {
  // --------------------------------------------------------------------------
  // Group setup
  // --------------------------------------------------------------------------

  it('returns a THREE.Group', () => {
    const { group } = convertToThreeScene([], makeEmptyMapData());
    expect(group).toBeInstanceOf(THREE.Group);
  });

  it('rotates the group -PI/2 on X to lay flat on XZ ground plane', () => {
    const { group } = convertToThreeScene([], makeEmptyMapData());
    expect(group.rotation.x).toBeCloseTo(-Math.PI / 2, 5);
  });

  it('returns stats with correct counts', () => {
    const buildings = [makeBuilding('b-0'), makeBuilding('b-1')];
    const { stats } = convertToThreeScene(buildings, makeEmptyMapData());
    expect(stats.buildingCount).toBeGreaterThan(0);
  });

  it('returns idMap with building ids', () => {
    const buildings = [makeBuilding('b-0'), makeBuilding('b-1')];
    const { idMap } = convertToThreeScene(buildings, makeEmptyMapData());
    expect(idMap).toContain('b-0');
    expect(idMap).toContain('b-1');
  });

  // --------------------------------------------------------------------------
  // Road mesh tagging
  // --------------------------------------------------------------------------

  it('main road mesh has userData.meshType = "road"', () => {
    const seg = [new THREE.Vector2(0, 0), new THREE.Vector2(100, 0)];
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), roads: { main: [seg], major: [], minor: [] } };
    const { group } = convertToThreeScene([], mapData);
    const roads = collectMeshesByType(group, 'road');
    expect(roads.length).toBeGreaterThanOrEqual(1);
  });

  it('major road mesh has userData.meshType = "road"', () => {
    const seg = [new THREE.Vector2(0, 0), new THREE.Vector2(100, 0)];
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), roads: { main: [], major: [seg], minor: [] } };
    const { group } = convertToThreeScene([], mapData);
    const roads = collectMeshesByType(group, 'road');
    expect(roads.length).toBeGreaterThanOrEqual(1);
  });

  it('minor road mesh has userData.meshType = "road"', () => {
    const seg = [new THREE.Vector2(0, 0), new THREE.Vector2(100, 0)];
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), roads: { main: [], major: [], minor: [seg] } };
    const { group } = convertToThreeScene([], mapData);
    const roads = collectMeshesByType(group, 'road');
    expect(roads.length).toBeGreaterThanOrEqual(1);
  });

  it('all three road types produce meshes tagged with meshType = "road"', () => {
    const { group } = convertToThreeScene([], makeMapDataWithRoads());
    const roads = collectMeshesByType(group, 'road');
    // main + major + minor = 3 road meshes
    expect(roads.length).toBe(3);
  });

  it('road mesh name contains "Roads_"', () => {
    const { group } = convertToThreeScene([], makeMapDataWithRoads());
    const roadMeshes: THREE.Mesh[] = [];
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.name.startsWith('Roads_')) {
        roadMeshes.push(obj);
      }
    });
    expect(roadMeshes.length).toBeGreaterThan(0);
  });

  // --------------------------------------------------------------------------
  // Park mesh tagging
  // --------------------------------------------------------------------------

  it('park mesh has userData.meshType = "park"', () => {
    const park = makeSquarePolygon(10, 10, 50);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), parks: [park] };
    const { group } = convertToThreeScene([], mapData);
    const parks = collectMeshesByType(group, 'park');
    expect(parks.length).toBe(1);
  });

  it('multiple parks each get meshType = "park"', () => {
    const p1 = makeSquarePolygon(0, 0, 30);
    const p2 = makeSquarePolygon(100, 100, 40);
    const p3 = makeSquarePolygon(200, 50, 25);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), parks: [p1, p2, p3] };
    const { group } = convertToThreeScene([], mapData);
    const parks = collectMeshesByType(group, 'park');
    expect(parks.length).toBe(3);
  });

  it('park mesh name starts with "Park_"', () => {
    const park = makeSquarePolygon(10, 10, 50);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), parks: [park] };
    const { group } = convertToThreeScene([], mapData);
    const parkMeshes: THREE.Mesh[] = [];
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.name.startsWith('Park_')) {
        parkMeshes.push(obj);
      }
    });
    expect(parkMeshes.length).toBe(1);
  });

  // --------------------------------------------------------------------------
  // River mesh tagging
  // --------------------------------------------------------------------------

  it('river mesh has userData.meshType = "river"', () => {
    const river = makeSquarePolygon(0, 0, 200);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), riverPolygon: river };
    const { group } = convertToThreeScene([], mapData);
    const rivers = collectMeshesByType(group, 'river');
    expect(rivers.length).toBe(1);
  });

  it('river mesh name is "River"', () => {
    const river = makeSquarePolygon(0, 0, 200);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), riverPolygon: river };
    const { group } = convertToThreeScene([], mapData);
    let riverMesh: THREE.Mesh | null = null;
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.name === 'River') riverMesh = obj;
    });
    expect(riverMesh).not.toBeNull();
    expect((riverMesh as unknown as THREE.Mesh).userData.meshType).toBe('river');
  });

  it('degenerate riverPolygon (<3 vertices) produces no river mesh', () => {
    const mapData: GeneratedMapData = {
      ...makeEmptyMapData(),
      riverPolygon: [new THREE.Vector2(0, 0), new THREE.Vector2(10, 0)],
    };
    const { group } = convertToThreeScene([], mapData);
    const rivers = collectMeshesByType(group, 'river');
    expect(rivers.length).toBe(0);
  });

  // --------------------------------------------------------------------------
  // Sea mesh tagging
  // --------------------------------------------------------------------------

  it('sea mesh has userData.meshType = "sea"', () => {
    const sea = makeSquarePolygon(-500, -500, 1000);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), seaPolygon: sea };
    const { group } = convertToThreeScene([], mapData);
    const seas = collectMeshesByType(group, 'sea');
    expect(seas.length).toBe(1);
  });

  it('sea mesh name is "Sea"', () => {
    const sea = makeSquarePolygon(-500, -500, 1000);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), seaPolygon: sea };
    const { group } = convertToThreeScene([], mapData);
    let seaMesh: THREE.Mesh | null = null;
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.name === 'Sea') seaMesh = obj;
    });
    expect(seaMesh).not.toBeNull();
    expect((seaMesh as unknown as THREE.Mesh).userData.meshType).toBe('sea');
  });

  it('degenerate seaPolygon (<3 vertices) produces no sea mesh', () => {
    const mapData: GeneratedMapData = {
      ...makeEmptyMapData(),
      seaPolygon: [new THREE.Vector2(0, 0)],
    };
    const { group } = convertToThreeScene([], mapData);
    const seas = collectMeshesByType(group, 'sea');
    expect(seas.length).toBe(0);
  });

  // --------------------------------------------------------------------------
  // Coastline mesh (no meshType — just a name check)
  // --------------------------------------------------------------------------

  it('coastline polygon produces a "Coastline" mesh', () => {
    const coast = makeSquarePolygon(0, 0, 300);
    const mapData: GeneratedMapData = { ...makeEmptyMapData(), coastline: coast };
    const { group } = convertToThreeScene([], mapData);
    let found = false;
    group.traverse(obj => { if (obj.name === 'Coastline') found = true; });
    expect(found).toBe(true);
  });

  // --------------------------------------------------------------------------
  // Buildings
  // --------------------------------------------------------------------------

  it('building mesh has isMergedBuildings = true in userData', () => {
    const { group } = convertToThreeScene([makeBuilding('b-0')], makeEmptyMapData());
    let found = false;
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.userData.isMergedBuildings) found = true;
    });
    expect(found).toBe(true);
  });

  it('building mesh name is "Buildings"', () => {
    const { group } = convertToThreeScene([makeBuilding('b-0')], makeEmptyMapData());
    let found = false;
    group.traverse(obj => { if (obj.name === 'Buildings') found = true; });
    expect(found).toBe(true);
  });

  // --------------------------------------------------------------------------
  // Full-scene integration (all features together)
  // --------------------------------------------------------------------------

  it('full scene with buildings, roads, parks, river, sea produces tagged meshes for each type', () => {
    const buildings = [makeBuilding('b-0'), makeBuilding('b-1', 30)];
    const mapData: GeneratedMapData = {
      roads: {
        main: [[new THREE.Vector2(0, 0), new THREE.Vector2(100, 0)]],
        major: [[new THREE.Vector2(0, 50), new THREE.Vector2(100, 50)]],
        minor: [],
      },
      coastline: [],
      coastlineRoads: [],
      seaPolygon: makeSquarePolygon(-500, -500, 1000),
      riverPolygon: makeSquarePolygon(10, 10, 100),
      secondaryRiver: [],
      parks: [makeSquarePolygon(200, 200, 50)],
    };
    const { group } = convertToThreeScene(buildings, mapData);

    expect(collectMeshesByType(group, 'road').length).toBeGreaterThanOrEqual(2);
    expect(collectMeshesByType(group, 'park').length).toBe(1);
    expect(collectMeshesByType(group, 'river').length).toBe(1);
    expect(collectMeshesByType(group, 'sea').length).toBe(1);

    let hasBuildings = false;
    group.traverse(obj => {
      if (obj instanceof THREE.Mesh && obj.userData.isMergedBuildings) hasBuildings = true;
    });
    expect(hasBuildings).toBe(true);
  });
});

// ── getBuildingColorByHeight ─────────────────────────────────────────────────

describe('getBuildingColorByHeight', () => {
  it('returns a CSS rgb() string', () => {
    const color = getBuildingColorByHeight(makeBuilding('b', 10));
    expect(color).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  });

  it('short building (h=5) produces lighter color than tall building (h=50)', () => {
    const short = makeBuilding('b-short', 5);
    const tall = makeBuilding('b-tall', 50);
    const colorShort = getBuildingColorByHeight(short);
    const colorTall = getBuildingColorByHeight(tall);

    const parseRed = (c: string) => parseInt(c.match(/rgb\((\d+),/)![1]);
    expect(parseRed(colorShort)).toBeGreaterThan(parseRed(colorTall));
  });

  it('very tall building (h >= 50) clips at normalized = 1', () => {
    const c50 = getBuildingColorByHeight(makeBuilding('b', 50));
    const c100 = getBuildingColorByHeight(makeBuilding('b', 100));
    // Both normalize to 1.0, output should be identical
    expect(c50).toBe(c100);
  });
});
