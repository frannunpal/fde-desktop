/**
 * DuctMesh — the visible duct runs.
 *
 * Each network segment becomes a cylinder between its two node positions.
 * With explodedView on, node Y positions are lifted by their floor offset,
 * so vertical risers stretch naturally and horizontal branches stay visible.
 */
import { useMemo } from 'react';
import * as THREE from 'three';
import { DUCT_NETWORK, type DuctNetwork } from '../../../Domain/Entities/DuctNetwork';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { nodeOffsetY } from '../../Layout/explodedLayout';

const DUCT_RADIUS = 0.28;
const SUPPLY_COLOR = new THREE.Color('#94a3b8');
const RETURN_COLOR = new THREE.Color('#64748b');
const UNIT_COLOR = new THREE.Color('#38bdf8');

interface SegMeshProps {
  from: string;
  to: string;
}

function visualPosition(network: DuctNetwork, nodeId: string, exploded: boolean): THREE.Vector3 {
  const node = network.nodes[nodeId];
  return new THREE.Vector3(
    node.position.x,
    node.position.y + nodeOffsetY(node, exploded),
    node.position.z,
  );
}

function SegMesh({ from, to }: SegMeshProps) {
  const exploded = useHvacStore(s => s.explodedView);
  const setHovered = useHvacStore(s => s.setHoveredElement);
  const setSelected = useHvacStore(s => s.setSelectedElement);
  const seg = DUCT_NETWORK.segments.find(s => s.from === from && s.to === to);

  const { geometry, position, quaternion } = useMemo(() => {
    const a = visualPosition(DUCT_NETWORK, from, exploded);
    const b = visualPosition(DUCT_NETWORK, to, exploded);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b);
    const dir = b.clone().sub(a).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    const geo = new THREE.CylinderGeometry(DUCT_RADIUS, DUCT_RADIUS, len, 8, 1, true);
    return { geometry: geo, position: mid, quaternion: quat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, exploded]);

  const nodeTo = DUCT_NETWORK.nodes[to];
  const isSupply = nodeTo.isSupply;
  const isUnit = nodeTo.type === 'unit';

  return (
    <mesh
      geometry={geometry}
      position={position}
      quaternion={quaternion}
      onPointerOver={() => setHovered?.({ type: 'duct', id: seg?.id ?? `${from}-${to}` })}
      onPointerOut={() => setHovered?.(null)}
      onClick={() => setSelected?.({ type: 'duct', id: seg?.id ?? `${from}-${to}` })}
    >
      <meshStandardMaterial
        color={isUnit ? UNIT_COLOR : isSupply ? SUPPLY_COLOR : RETURN_COLOR}
        metalness={0.45}
        roughness={0.4}
        transparent
        opacity={0.45}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Small sphere at a junction/unit node (grills are handled by GrillMarkers). */
function NodeMarker({ nodeId }: { nodeId: string }) {
  const exploded = useHvacStore(s => s.explodedView);
  const setHovered = useHvacStore(s => s.setHoveredElement);
  const setSelected = useHvacStore(s => s.setSelectedElement);
  const node = DUCT_NETWORK.nodes[nodeId];
  const isUnit = node.type === 'unit';
  const color = isUnit ? UNIT_COLOR : '#cbd5e1';

  return (
    <mesh
      position={visualPosition(DUCT_NETWORK, nodeId, exploded)}
      onPointerOver={() => setHovered?.({ type: 'unit', id: nodeId })}
      onPointerOut={() => setHovered?.(null)}
      onClick={() => setSelected?.({ type: 'unit', id: nodeId })}
    >
      <sphereGeometry args={[0.24, 10, 10]} />
      <meshStandardMaterial color={color} metalness={0.3} roughness={0.5} />
    </mesh>
  );
}

export function DuctMesh() {
  const exploded = useHvacStore(s => s.explodedView);
  void exploded; // SegMesh subscribes individually; this keeps DuctMesh reactive-ish

  return (
    <group name="duct-mesh">
      {DUCT_NETWORK.segments.map(seg => (
        <SegMesh key={seg.id} from={seg.from} to={seg.to} />
      ))}
      {Object.keys(DUCT_NETWORK.nodes).map(id =>
        DUCT_NETWORK.nodes[id].type === 'junction' || DUCT_NETWORK.nodes[id].type === 'unit' ? (
          <NodeMarker key={id} nodeId={id} />
        ) : null,
      )}
    </group>
  );
}