/**
 * HvacScene — the R3F Canvas for the HVAC building.
 * Lighting, orbit controls, static scene (building + ducts + grills) and the
 * animated particle field. Mirrors the ThreeRenderer layout from cities.
 */
import { type FC } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { BUILDING_PLAN } from '../../../Domain/Entities/BuildingPlan';
import { BuildingShell } from './BuildingShell';
import { DuctMesh } from './DuctMesh';
import { GrillMarkers } from './GrillMarkers';
import { AirParticles } from './AirParticles';
import { SelectionBox } from './SelectionBox';
import { FluidFieldByFloor } from './FluidField';
import { FluidSurfaceMesh } from './FluidSurfaceMesh';
import { PointerFluidInteraction } from './PointerFluidInteraction';

const CAMERA_CONSTRAINTS = {
  MIN_DISTANCE: 5,
  MAX_DISTANCE: 80,
  MAX_POLAR_DEG: 1.45, // allow almost full orbit but not below ground
} as const;

export const HvacScene: FC = () => {
  return (
    <Canvas
      frameloop="always"
      camera={{ position: [26, 18, 30], fov: 45, near: 0.5, far: 200 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <color attach="background" args={['#0b1020']} />
      <fog attach="fog" args={['#0b1020', 60, 140]} />

      <ambientLight intensity={0.5} />
      <hemisphereLight intensity={0.4} color="#93c5fd" groundColor="#334155" />
      <directionalLight
        position={[12, 24, 8]}
        intensity={1.6}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Ground reference */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
      <gridHelper args={[60, 20, '#1e293b', '#1e293b']} position={[0, 0.02, 0]} />

      {/* The building + ducts + particles */}
      <BuildingShell />
      <DuctMesh />
      <GrillMarkers />
      <AirParticles />

      {/* Green highlight box on hover/selection */}
      <SelectionBox />

      {/* Offscreen Stable-Fluids solvers (one per floor) */}
      <FluidFieldByFloor />

      {/* One liquid surface per floor, visualizing the density field */}
      {Array.from({ length: BUILDING_PLAN.floorCount }, (_, i) => (
        <FluidSurfaceMesh key={i} floor={i} />
      ))}

      {/* Subtle pointer splats into the fluid (one solver per floor) */}
      <PointerFluidInteraction />

      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        minDistance={CAMERA_CONSTRAINTS.MIN_DISTANCE}
        maxDistance={CAMERA_CONSTRAINTS.MAX_DISTANCE}
        maxPolarAngle={CAMERA_CONSTRAINTS.MAX_POLAR_DEG}
        target={[0, 6, 0]}
      />
    </Canvas>
  );
};

export default HvacScene;