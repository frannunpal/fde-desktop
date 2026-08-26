/**
 * GrillMarkers — interactive grill plates at supply/return grill nodes.
 * Supply grills: green when open (air flows out), red when closed.
 * Return grills: amber when open (collects air), red when closed.
 * Clicking a grill toggles its state — the airflow reacts immediately.
 */
import * as THREE from 'three';
import { DUCT_NETWORK } from '../../../Domain/Entities/DuctNetwork';
import { useHvacStore } from '../../../Infrastructure/Stores';
import { nodeOffsetY } from '../../Layout/explodedLayout';

const OPEN_COLOR = new THREE.Color('#22c55e');
const CLOSED_COLOR = new THREE.Color('#ef4444');
const RETURN_OPEN_COLOR = new THREE.Color('#facc15');
const RETURN_CLOSED_COLOR = new THREE.Color('#ef4444');

type GrillType = 'supply' | 'return';

interface GrillProps {
  grillId: string;
  kind: GrillType;
}

export function GrillMarker({ grillId, kind }: GrillProps) {
  const node = DUCT_NETWORK.nodes[grillId];
  const supplyOpen = useHvacStore(s => s.grillOpen[grillId] !== false);
  const returnOpen = useHvacStore(s => s.returnGrillOpen[grillId] !== false);
  const exploded = useHvacStore(s => s.explodedView);
  const toggleGrill = useHvacStore(s => s.toggleGrill);
  const toggleReturnGrill = useHvacStore(s => s.toggleReturnGrill);
  const setHovered = useHvacStore(s => s.setHoveredElement);
  const setSelected = useHvacStore(s => s.setSelectedElement);

  const isSupply = kind === 'supply';
  const open = isSupply ? supplyOpen : returnOpen;
  const color = isSupply
    ? open
      ? OPEN_COLOR
      : CLOSED_COLOR
    : open
      ? RETURN_OPEN_COLOR
      : RETURN_CLOSED_COLOR;

  const handleClick = () => {
    if (isSupply) toggleGrill(grillId);
    else toggleReturnGrill(grillId);
    setSelected?.({ type: 'grill', id: grillId });
  };

  return (
    <group
      position={[
        node.position.x,
        node.position.y + nodeOffsetY(node, exploded),
        node.position.z,
      ]}
      onClick={handleClick}
      onPointerOver={() => setHovered?.({ type: 'grill', id: grillId })}
      onPointerOut={() => setHovered?.(null)}
    >
      {/* Plate */}
      <mesh data-testid={`${grillId}-plate`}>
        <boxGeometry args={[1.5, 0.9, 0.12]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={open ? 0.5 : 0.25}
          transparent
          opacity={0.95}
        />
      </mesh>
      {/* Slats */}
      <mesh>
        <boxGeometry args={[1.3, 0.1, 0.16]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[1.3, 0.1, 0.16]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0, -0.22, 0]}>
        <boxGeometry args={[1.3, 0.1, 0.16]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

export function GrillMarkers() {
  return (
    <group name="grill-markers">
      {DUCT_NETWORK.supplyGrillIds.map(id => (
        <GrillMarker key={id} grillId={id} kind="supply" />
      ))}
      {DUCT_NETWORK.returnGrillIds.map(id => (
        <GrillMarker key={id} grillId={id} kind="return" />
      ))}
    </group>
  );
}