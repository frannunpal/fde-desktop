/**
 * BuildingShell — the 3-story building as translucent boxes.
 * Each floor is a semi-transparent box (compact, no exploded view).
 *
 * NOTE (z-fighting fix, Fase F): the ground plane sits at y=0 and floor 0's
 * bottom face would be coplanar with it → whole building lifted by
 * BUILDING_LIFT so orbit camera angles don't z-fight.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { BUILDING_PLAN, BUILDING_LIFT } from '../../../Domain/Entities/BuildingPlan';
import { useHvacStore } from '../../../Infrastructure/Stores';

const FLOOR_COLOR = new THREE.Color('#5c7cfa');
const EDGE_COLOR = new THREE.Color('#748ffc');

function FloorBox({ index }: { index: number }) {
  const setHovered = useHvacStore(s => s.setHoveredElement);
  const setSelected = useHvacStore(s => s.setSelectedElement);
  const y = BUILDING_LIFT + (index + 0.5) * BUILDING_PLAN.floorHeight;

  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), []);

  return (
    <group position={[0, y, 0]}>
      <mesh
        onPointerOver={() => setHovered?.({ type: 'floor', id: String(index) })}
        onPointerOut={() => setHovered?.(null)}
        onClick={() => setSelected?.({ type: 'floor', id: String(index) })}
      >
        <boxGeometry args={[BUILDING_PLAN.width, BUILDING_PLAN.floorHeight, BUILDING_PLAN.depth]} />
        <meshPhysicalMaterial
          color={FLOOR_COLOR}
          transparent
          opacity={0.1}
          roughness={0.4}
          metalness={0.1}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <lineSegments geometry={edges} scale={[BUILDING_PLAN.width, BUILDING_PLAN.floorHeight, BUILDING_PLAN.depth]}>
        <lineBasicMaterial color={EDGE_COLOR} transparent opacity={0.5} />
      </lineSegments>
    </group>
  );
}

export function BuildingShell() {
  const floors = Array.from({ length: BUILDING_PLAN.floorCount }, (_, i) => i);
  return (
    <group name="building-shell">
      {floors.map(i => (
        <FloorBox key={i} index={i} />
      ))}
    </group>
  );
}