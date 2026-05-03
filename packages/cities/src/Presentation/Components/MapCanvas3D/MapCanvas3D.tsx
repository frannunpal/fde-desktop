/**
 * MapCanvas3D - 3D canvas component for city visualization
 *
 * Wraps the R3F Canvas with OrbitControls and scene components.
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { type FC, useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Scene3D } from '../Scene3D/Scene3D'
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator'

// ============================================================================
// Props
// ============================================================================

export interface MapCanvas3DProps {
  /** Enable stats overlay (Ctrl+Shift+S to toggle) */
  showStats?: boolean
  /** Initial camera position */
  cameraPosition?: [number, number, number]
  /** Enable shadows (expensive) */
  shadows?: boolean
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
 */
export const MapCanvas3D: FC<MapCanvas3DProps> = ({
  showStats = false,
  cameraPosition = [0, 400, 600],
  shadows = false,
}) => {
  const [statsEnabled, setStatsEnabled] = useState(showStats)
  const { isInitialized, cameraPosition: recommendedCamera } = useSceneCoordinator()

  // Keyboard shortcut para stats: Ctrl+Shift+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        setStatsEnabled((s) => !s)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Usar posición recomendada o la proporcionada
  const actualCameraPosition = isInitialized
    ? ([recommendedCamera.x, recommendedCamera.y, recommendedCamera.z] as [number, number, number])
    : cameraPosition

  return (
    <Canvas
      camera={{
        position: actualCameraPosition,
        fov: 45,
        near: 1,
        far: 10000,
        up: [0, 1, 0], // Y-up estándar
      }}
      shadows={shadows}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
        alpha: false,
        depth: true,
        stencil: false,
        // ACESFilmic tone mapping compresses bright sky highlights into visible range
        toneMapping: 4, // THREE.ACESFilmicToneMapping = 4
        toneMappingExposure: 1.0,
      }}
    >
      {/* Escena 3D */}
      <Scene3D showStats={statsEnabled} showGizmo={true} />

      {/* Controles de órbita */}
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.05}
        minDistance={10}
        maxDistance={2000}
        maxPolarAngle={Math.PI / 2 - 0.01} // Prevent going below ground
        minPolarAngle={0.1}
      />
    </Canvas>
  )
}