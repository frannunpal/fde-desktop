/**
 * SelectionBox — green box highlight around the hovered/selected element.
 * Shown on hover AND click (Fran's choice 2026-08-26).
 *
 * Pure R3F component: reads hoveredElement/selectedElement from the store and
 * renders an EdgesGeometry box scaled to the element's dimensions.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { BUILDING_PLAN, BUILDING_LIFT } from '../../../Domain/Entities/BuildingPlan';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { useHvacStore, type HoverableElement } from '../../../Infrastructure/Stores';
import { UNIT_BOX_DIMS } from './DuctMesh';

const GREEN = new THREE.Color('#22c55e');

/** Same lift as BuildingShell (single source: BuildingPlan) — kept for tests. */
export const SELECTION_BUILDING_LIFT = BUILDING_LIFT;

export function elementBounds(el: HoverableElement): {
  position: [number, number, number];
  size: [number, number, number];
} | null {
  if (el.type === 'floor') {
    const floor = Number(el.id);
    return {
      position: [0, SELECTION_BUILDING_LIFT + (floor + 0.5) * BUILDING_PLAN.floorHeight, 0],
      size: [BUILDING_PLAN.width, BUILDING_PLAN.floorHeight, BUILDING_PLAN.depth],
    };
  }

  if (el.type === 'unit') {
    const node = DUCT_NETWORK.getUnitNode();
    return {
      position: [node.position.x, node.position.y, node.position.z],
      size: [UNIT_BOX_DIMS[0], UNIT_BOX_DIMS[1], UNIT_BOX_DIMS[2]],
    };
  }

  if (el.type === 'grill') {
    const node = DUCT_NETWORK.nodes[el.id];
    if (!node) return null;
    return {
      position: [node.position.x, node.position.y, node.position.z],
      size: [1.8, 1.1, 0.4],
    };
  }

  if (el.type === 'duct') {
    const seg = DUCT_NETWORK.segments.find(s => s.id === el.id);
    if (!seg) return null;
    const a = DUCT_NETWORK.nodes[seg.from];
    const b = DUCT_NETWORK.nodes[seg.to];
    const ax = a ? a.position.x : 0;
    const ay = a ? a.position.y : 0;
    const az = a ? a.position.z : 0;
    const bx = b ? b.position.x : 0;
    const by = b ? b.position.y : 0;
    const bz = b ? b.position.z : 0;
    return {
      position: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2],
      size: [Math.abs(bx - ax) + 0.5, Math.abs(by - ay) + 0.5, Math.abs(bz - az) + 0.5],
    };
  }

  return null;
}

export function SelectionBox() {
  const hovered = useHvacStore(s => s.hoveredElement);
  const selected = useHvacStore(s => s.selectedElement);

  const active = selected ?? hovered;

  const edges = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    return new THREE.EdgesGeometry(box);
  }, []);

  const bounds = useMemo(
    () => (active ? elementBounds(active) : null),
    [active],
  );

  if (!active || !bounds) return null;

  return (
    <lineSegments
      geometry={edges}
      position={bounds.position}
      scale={bounds.size}
      frustumCulled={false}
    >
      <lineBasicMaterial color={GREEN} linewidth={2} transparent opacity={0.9} />
    </lineSegments>
  );
}