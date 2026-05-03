/**
 * CityLighting - Dynamic lighting driven by the day/night cycle.
 *
 * Uses useFrame to mutate THREE objects directly each frame — this ensures
 * lighting updates are visible without React re-renders.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';

export function CityLighting() {
  const hemisphereRef = useRef<THREE.HemisphereLight>(null);
  const directionalRef = useRef<THREE.DirectionalLight>(null);

  const { atmosphereParams, sunPosition } = useDayNightCycle();

  useFrame(() => {
    if (hemisphereRef.current) {
      hemisphereRef.current.color.set(atmosphereParams.skyColor);
      hemisphereRef.current.groundColor.set(atmosphereParams.groundColor);
      hemisphereRef.current.intensity = atmosphereParams.hemisphereIntensity;
    }
    if (directionalRef.current) {
      directionalRef.current.color.set(atmosphereParams.sunColor);
      directionalRef.current.intensity = atmosphereParams.sunIntensity;
      directionalRef.current.position.set(...sunPosition);
    }
  });

  return (
    <>
      {/* Small ambient so the city is legible even at night */}
      <ambientLight intensity={0.05} />

      <hemisphereLight
        ref={hemisphereRef}
        args={[atmosphereParams.skyColor, atmosphereParams.groundColor, atmosphereParams.hemisphereIntensity]}
      />

      <directionalLight
        ref={directionalRef}
        position={sunPosition}
        color={atmosphereParams.sunColor}
        intensity={atmosphereParams.sunIntensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={500}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
        shadow-bias={-0.0001}
      />

      <fogExp2
        attach="fog"
        args={[atmosphereParams.fogColor, atmosphereParams.fogDensity]}
      />
    </>
  );
}
