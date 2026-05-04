/**
 * CityLighting - Dynamic lighting component
 *
 * Uses useFrame to mutate THREE objects directly each frame — this ensures
 * lighting updates are visible without React re-renders.
 *
 * Shadow and ambient parameters come from the flat citiesStore, controlled
 * by Theatre.js when the editor is active.
 *
 * @see docs/plans/render-state-unification.md
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useRenderState } from '../../Hooks/useRenderState';

export function CityLighting() {
  const hemisphereRef = useRef<THREE.HemisphereLight>(null);
  const directionalRef = useRef<THREE.DirectionalLight>(null);

  const render = useRenderState();

  // Shadow and ambient params from flat store (Theatre.js controlled)
  const baseAmbientIntensity = useCitiesStore(s => s.baseAmbientIntensity);
  const shadowMapSize = useCitiesStore(s => s.shadowMapSize);
  const shadowBias = useCitiesStore(s => s.shadowBias);
  const shadowCameraSize = useCitiesStore(s => s.shadowCameraSize);
  const shadowCameraFar = useCitiesStore(s => s.shadowCameraFar);
  const enableShadows = useCitiesStore(s => s.enableShadows);

  // Parse shadowMapSize string ('512'|'1024'|'2048'|'4096') to number tuple
  const parsedShadowMapSize = parseInt(shadowMapSize, 10) || 2048;

  useFrame(() => {
    if (hemisphereRef.current) {
      hemisphereRef.current.color.set(render.skyColor);
      hemisphereRef.current.groundColor.set(render.groundColor);
      hemisphereRef.current.intensity = render.hemisphereIntensity;
    }
    if (directionalRef.current) {
      directionalRef.current.color.set(render.sunColor);
      directionalRef.current.intensity = render.sunIntensity;
      directionalRef.current.position.set(...render.sunPosition);
    }
  });

  const half = shadowCameraSize / 2;

  return (
    <>
      {/* Small ambient so the city is legible even at night */}
      <ambientLight intensity={baseAmbientIntensity} />

      <hemisphereLight
        ref={hemisphereRef}
        args={[render.skyColor, render.groundColor, render.hemisphereIntensity]}
      />

      <directionalLight
        ref={directionalRef}
        position={render.sunPosition}
        color={render.sunColor}
        intensity={render.sunIntensity}
        castShadow={enableShadows}
        shadow-mapSize={[parsedShadowMapSize, parsedShadowMapSize]}
        shadow-camera-far={shadowCameraFar}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-bias={shadowBias}
      />

      <fogExp2 attach="fog" args={[render.fogColor, render.fogDensity]} />
    </>
  );
}
