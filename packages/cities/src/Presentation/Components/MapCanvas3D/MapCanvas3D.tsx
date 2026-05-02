/**
 * MapCanvas3D - 3D canvas component for city visualization
 *
 * Wraps the R3F Canvas with OrbitControls and scene components.
 * Uses Scene3D compositior with AtmospherePipeline and PostProcessingPipeline.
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
  /** Enable post-processing effects */
  enablePostProcessing?: boolean
  /** Use Takram Atmosphere (advanced) instead of SimpleSky */
  useAdvancedAtmosphere?: boolean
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
 * - Post-processing con N8AO, Bloom, Vignette, SMAA, Dithering
 * - Atmosphere pipeline con Takram (cielo, estrellas, luces)
 */
export const MapCanvas3D: FC<MapCanvas3DProps> = ({
  showStats = false,
  cameraPosition = [0, 400, 600],
  shadows = false,
  enablePostProcessing = true,
  useAdvancedAtmosphere = true, // Takram Atmosphere por defecto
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
        near: 0.1,
        far: 10000,
        up: [0, 1, 0], // Y-up estándar
      }}
      shadows={shadows}
      gl={{
        powerPreference: 'high-performance',
        antialias: false, // SMAA lo reemplaza
        alpha: false,
        depth: true,
        stencil: false, // N8AO deshabilitado - stencil no necesario
      }}
    >
      {/* Escena compuesta con AtmospherePipeline + PostProcessingPipeline */}
      <Scene3D
        enablePostProcessing={enablePostProcessing}
        showStats={statsEnabled}
        showGizmo={true}
        useAdvancedAtmosphere={useAdvancedAtmosphere}
      />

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