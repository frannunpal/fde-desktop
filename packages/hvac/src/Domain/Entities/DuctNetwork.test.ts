/**
 * DuctNetwork tests — graph topology of the fixed 3-story building.
 *
 * TDD: written before buildDuctNetwork implementation.
 */
import { describe, it, expect } from 'vitest';
import { BUILDING_PLAN } from './BuildingPlan';
import { buildDuctNetwork, DUCT_NETWORK, type DuctNetwork } from './DuctNetwork';
import type { DuctNode } from './DuctNode';

/** All nodes are reachable traversing edges in EITHER direction (undirected BFS). */
function assertReachableFromUnit(network: DuctNetwork) {
  const unit = network.getUnitNode();
  const visited = new Set<string>();
  const queue = [unit.id];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const out = network.getOutgoingSegments(id);
    const inc = network.getIncomingSegments(id);
    for (const seg of [...out, ...inc]) {
      queue.push(seg.from === id ? seg.to : seg.from);
    }
  }
  for (const node of Object.values(network.nodes)) {
    expect(visited.has(node.id), `node ${node.id} reachable from AHU`).toBe(true);
  }
}

describe('BUILDING_PLAN', () => {
  it('defines exactly 3 floors with 4m height', () => {
    expect(BUILDING_PLAN.floorCount).toBe(3);
    expect(BUILDING_PLAN.floorHeight).toBe(4);
  });

  it('has a positive footprint', () => {
    expect(BUILDING_PLAN.width).toBeGreaterThan(0);
    expect(BUILDING_PLAN.depth).toBeGreaterThan(0);
  });
});

describe('buildDuctNetwork', () => {
  const network = buildDuctNetwork();

  it('has one AHU unit', () => {
    const units = Object.values(network.nodes).filter(n => n.type === 'unit');
    expect(units).toHaveLength(1);
    expect(network.getUnitNode().type).toBe('unit');
  });

  it('has 2 supply grills per floor', () => {
    for (let floor = 0; floor < BUILDING_PLAN.floorCount; floor++) {
      const grills = Object.values(network.nodes).filter(
        n => n.type === 'grill' && n.isSupply && n.floor === floor,
      );
      expect(grills, `floor ${floor} supply grills`).toHaveLength(2);
    }
  });

  it('has 2 return grills per floor', () => {
    for (let floor = 0; floor < BUILDING_PLAN.floorCount; floor++) {
      const grills = Object.values(network.nodes).filter(
        n => n.type === 'grill' && !n.isSupply && n.floor === floor,
      );
      expect(grills, `floor ${floor} return grills`).toHaveLength(2);
    }
  });

  it('has a valid supply riser connecting all floors', () => {
    // supply-junc-{floor} exist and are vertically stacked
    for (let floor = 0; floor < BUILDING_PLAN.floorCount; floor++) {
      const junc = network.getNode(`supply-junc-${floor}`);
      expect(junc).toBeDefined();
      expect(junc!.floor).toBe(floor);
    }
    const j0 = network.getNode('supply-junc-0')!.position;
    const j1 = network.getNode('supply-junc-1')!.position;
    expect(j1.y).toBeGreaterThan(j0.y);
    expect(j1.x).toBe(j0.x);
    expect(j1.z).toBe(j0.z);
  });

  it('has a valid return riser', () => {
    for (let floor = 0; floor < BUILDING_PLAN.floorCount; floor++) {
      expect(network.getNode(`ret-junc-${floor}`)).toBeDefined();
    }
  });

  it('every node is reachable from the unit (connected graph)', () => {
    assertReachableFromUnit(network);
  });

  it('every segment has positive length', () => {
    for (const seg of network.segments) {
      expect(seg.length, `segment ${seg.id}`).toBeGreaterThan(0);
    }
  });

  it('every segment references existing nodes', () => {
    for (const seg of network.segments) {
      expect(network.nodes[seg.from], `from ${seg.from}`).toBeDefined();
      expect(network.nodes[seg.to], `to ${seg.to}`).toBeDefined();
    }
  });

  it('nodes carry correct floor Y coordinates', () => {
    for (let floor = 0; floor < BUILDING_PLAN.floorCount; floor++) {
      for (const node of Object.values(network.nodes)) {
        if (node.floor !== floor) continue;
        const expectedY = (floor + 1) * BUILDING_PLAN.floorHeight - 0.5;
        expect(node.position.y, `node ${node.id} on floor ${floor}`).toBeCloseTo(expectedY, 3);
      }
    }
  });

  it('network is a singleton with stable topology', () => {
    expect(DUCT_NETWORK).toBe(buildDuctNetwork());
    expect(Object.keys(DUCT_NETWORK.nodes).length).toBeGreaterThan(10);
  });

  it('outgoing segments from the unit go up the supply riser', () => {
    const out = network.getOutgoingSegments(network.getUnitNode().id);
    expect(out.length).toBeGreaterThan(0);
    for (const seg of out) {
      expect(network.nodes[seg.to].isSupply).toBe(true);
    }
  });

  it('return grills feed the return riser (outgoing toward return) and are NOT terminals on the supply side', () => {
    for (const node of Object.values(network.nodes)) {
      if (node.type === 'grill' && !node.isSupply) {
        const out = network.getOutgoingSegments(node.id);
        expect(out.length, `return grill ${node.id}`).toBeGreaterThan(0);
        for (const seg of out) {
          expect(network.nodes[seg.to].isSupply, `return grill ${node.id} → retorno`).toBe(false);
        }
      }
    }
  });

  it('supply grills have no outgoing segments (terminals)', () => {
    for (const node of Object.values(network.nodes)) {
      if (node.type === 'grill' && node.isSupply) {
        expect(network.getOutgoingSegments(node.id), `supply grill ${node.id}`).toHaveLength(0);
      }
    }
  });

  it('exposes typed accessors consistent with the node map', () => {
    const grillNode: DuctNode | undefined = network.getNode('grill-s-0-0');
    expect(grillNode?.type).toBe('grill');
  });
});
