/**
 * MapCanvas3D - 3D canvas component for city visualization
 *
 * Wraps the R3F Canvas with OrbitControls and scene components.
 * Includes Theatre.js integration for real-time parameter tweaking.
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { type ComponentRef, type FC, type RefObject, useState, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Scene3D } from '../Scene3D/Scene3D';
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator';
import { useWSADCameraMovement } from '../../Hooks/useWSADCameraMovement';
import { useCameraControls } from '../../Hooks/useCameraControls';
import { TheatreEditorProvider, TheatreEditorSheetProvider } from './TheatreEditor';
import { SceneInspectorLayout } from './SceneInspectorLayout';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

const CameraController: FC<{ controlsRef: RefObject<OrbitControlsImpl | null> }> = ({
  controlsRef,
}) => {
  useWSADCameraMovement({ controlsRef });

  // Expose controls globally for camera animations
  const setGlobalControlsRef = useCameraControls(s => s.setControlsRef);
  const setCameraPose = useCitiesStore(s => s.setCameraPose);
  const storedCameraPosition = useCitiesStore(s => s.cameraPosition);
  const storedCameraTarget = useCitiesStore(s => s.cameraTarget);

  useEffect(() => {
    if (controlsRef.current) {
      setGlobalControlsRef(controlsRef.current);
    }
    return () => {
      setGlobalControlsRef(null);
    };
  }, [controlsRef.current, setGlobalControlsRef]);

  // Restore stored pose on mount (and after any unexpected remount of OrbitControls).
  // The Canvas camera prop only seeds the initial position; if a remount happens
  // we rely on this to put the camera back where the user left it.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (storedCameraPosition) {
      controls.object.position.set(...storedCameraPosition);
    }
    if (storedCameraTarget) {
      controls.target.set(...storedCameraTarget);
    }
    if (storedCameraPosition || storedCameraTarget) {
      controls.update();
    }
    // Intentionally only on mount — we do not want to fight live user input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist pose at the end of each interaction. OrbitControls fires 'end'
  // when the user releases mouse / wheel / touch. This avoids flooding the
  // store on every frame while still capturing the final position.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleEnd = () => {
      const p = controls.object.position;
      const t = controls.target;
      setCameraPose([p.x, p.y, p.z], [t.x, t.y, t.z]);
    };
    controls.addEventListener('end', handleEnd);
    return () => {
      controls.removeEventListener('end', handleEnd);
    };
  }, [setCameraPose, controlsRef]);

  return null;
};

// ============================================================================
// Props
// ============================================================================

export interface MapCanvas3DProps {
  /** Enable stats overlay (Ctrl+Shift+S to toggle) */
  showStats?: boolean;
  /** Initial camera position */
  cameraPosition?: [number, number, number];
  /** Enable shadows (expensive) */
  shadows?: boolean;
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * 3D Canvas wrapper para visualización de ciudades.
 *
 * Configuración:
 * - Camera Y-up con OrbitControls
 * - Z-levels para evitar z-fighting
 * - Theatre.js integration when showTheatreEditor is true
 */
export const MapCanvas3D: FC<MapCanvas3DProps> = ({
  showStats = false,
  cameraPosition: defaultCameraPosition = [0, 400, 600],
  shadows = false,
}) => {
  const [statsEnabled, setStatsEnabled] = useState(showStats);
  const { isInitialized, cameraPosition: recommendedCamera } = useSceneCoordinator();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Camera parameters from store (editable via Theatre or defaults)
  const cameraFov = useCitiesStore(s => s.cameraFov);
  const cameraNear = useCitiesStore(s => s.cameraNear);
  const cameraFar = useCitiesStore(s => s.cameraFar);
  const orbitMinDistance = useCitiesStore(s => s.orbitMinDistance);
  const orbitMaxDistance = useCitiesStore(s => s.orbitMaxDistance);
  const orbitDampingFactor = useCitiesStore(s => s.orbitDampingFactor);
  const orbitMaxPolarAngle = useCitiesStore(s => s.orbitMaxPolarAngle);
  const orbitMinPolarAngle = useCitiesStore(s => s.orbitMinPolarAngle);
  const enableShadows = useCitiesStore(s => s.enableShadows);
  // Camera pose from store — shared between Theatre ON/OFF, survives reload
  const cameraPosition = useCitiesStore(s => s.cameraPosition);

  // Keyboard shortcut para stats: Ctrl+Shift+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        setStatsEnabled(s => !s);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Force R3F to re-measure when our container resizes (e.g. window maximize).
  // R3F has its own ResizeObserver, but framer-motion `layout` animations on
  // ancestor nodes can interleave with it; emitting a global resize ensures
  // the canvas catches up after the transform animation settles.
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      window.dispatchEvent(new Event('resize'));
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  // Initial camera position priority:
  //  1. Store pose (shared by both views, survives Theatre toggle and reload)
  //  2. SceneCoordinator recommendation (once mapData is loaded)
  //  3. Static prop fallback
  const actualCameraPosition = cameraPosition
    ? cameraPosition
    : isInitialized
      ? ([recommendedCamera.x, recommendedCamera.y, recommendedCamera.z] as [
          number,
          number,
          number,
        ])
      : defaultCameraPosition;

  return (
    <>
      {/* Theatre.js Studio initialization (outside Canvas) */}
      <TheatreEditorProvider />

      {/* 3-column layout when Theatre editor is active */}
      <SceneInspectorLayout>
        <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
          <Canvas
            camera={{
              position: actualCameraPosition,
              fov: cameraFov,
              near: cameraNear,
              far: cameraFar,
              up: [0, 1, 0], // Y-up estándar
            }}
            shadows={shadows || enableShadows}
            gl={{
              powerPreference: 'high-performance',
              antialias: true,
              alpha: false,
              depth: true,
              stencil: false,
              // Tone mapping is handled ONLY in the PostProcessingPipeline effect composer.
              // Setting NoToneMapping here avoids the double tone-mapping bug where
              // both the renderer AND the composer applied ACES_FILMIC independently.
              toneMapping: 0, // THREE.NoToneMapping — controlled by <ToneMapping> effect
              toneMappingExposure: 1.0,
            }}
          >
            {/* Theatre.js SheetProvider for R3F context */}
            <TheatreEditorSheetProvider>
              {/* Escena 3D */}
              <Scene3D showStats={statsEnabled} showGizmo={true} />

              {/* Controles de órbita */}
              <OrbitControls
                ref={controlsRef}
                makeDefault
                enableDamping
                dampingFactor={orbitDampingFactor}
                minDistance={orbitMinDistance}
                maxDistance={orbitMaxDistance}
                maxPolarAngle={orbitMaxPolarAngle}
                minPolarAngle={orbitMinPolarAngle}
              />

              {/* WSAD + Q/E camera translation while dragging */}
              <CameraController controlsRef={controlsRef} />
            </TheatreEditorSheetProvider>
          </Canvas>
        </div>
      </SceneInspectorLayout>
    </>
  );
};
