/**
 * SelectionBox — green box highlight around the hovered/selected element.
 * Shown on hover AND click (Fran's choice 2026-08-26).
 *
 * Pure R3F component: reads hoveredElement/selectedElement from the store and
 * renders an EdgesGeometry box scaled to the element's dimensions.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { useHvacStore, type HoverableElement } from '../../../Infrastructure/Stores';
import { nodeOffsetY } from '../../Layout/explodedLayout';

const GREEN = new THREE.Color('#22c55e');

/** Same lift as BuildingShell so the box aligns with the lifted floors. */
export const SELECTION_BUILDING_LIFT = 0.05;

export function elementBounds(el: HoverableElement, exploded: boolean): {
  position: [number, number, number];
  size: [number, number, number];
} | null {
  if (el.type === 'floor') {
    const floor = Number(el.id);
    return {
      position: [0, SELECTION_BUILDING_LIFT + (floor + 0.5) * BUILDING_PLAN.floorHeight + (exploded ? floor * 2.5 : 0), 0],
      size: [BUILDING_PLAN.width, BUILDING_PLAN.floorHeight, BUILDING_PLAN.depth],
    };
  }

  if (el.type === 'unit') {
    const node = DUCT_NETWORK.getUnitNode();
    return {
      position: [node.position.x, node.position.y + nodeOffsetY(node, exploded), node.position.z],
      size: [1.2, 1.2, 1.2],
    };
  }

  if (el.type === 'grill') {
    const node = DUCT_NETWORK.nodes[el.id];
    if (!node) return null;
    return {
      position: [
        node.position.x,
        node.position.y + nodeOffsetY(node, exploded),
        node.position.z,
      ],
      size: [1.8, 1.1, 0.4],
    };
  }

  if (el.type === 'duct') {
    const seg = DUCT_NETWORK.segments.find(s => s.id === el.id);
    if (!seg) return null;
    const a = DUCT_NETWORK.nodes[seg.from];
    const b = DUCT_NETWORK.nodes[seg.to];
    const fromPos = a ? [a.position.x, a.position.y + nodeOffsetY(a, exploded), a.position.z] : [0, 0, 0];
    const toPos = b ? [b.position.x, b.position.y + nodeOffsetY(b, exploded), b.position.z] : [0, 0, 0];
    return {
      position: [
        (fromPos[0] + toPos[0]) / 2,
        (fromPos[1] + toPos[1]) / 2,
        (fromPos[2] + toPos[2]) / 2,
      ],
      size: [
        Math.abs(toPos[0] - fromPos[0]) + 0.5,
        Math.abs(toPos[1] - fromPos[1]) + 0.5,
        Math.abs(toPos[2] - fromPos[2]) + 0.5,
      ],
    };
  }

  return null;
}

export function SelectionBox() {
  const hovered = useHvacStore(s => s.hoveredElement);
  const selected = useHvacStore(s => s.selectedElement);
  const exploded = useHvacStore(s => s.explodedView);

  const active = selected ?? hovered;

  const edges = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    return new THREE.EdgesGeometry(box);
  }, []);

  const bounds = useMemo(
    () => (active ? elementBounds(active, exploded) : null),
    [active, exploded],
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