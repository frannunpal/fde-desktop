/**
 * CityLighting - Iluminación atmosférica para la ciudad
 *
 * Proporciona HemisphereLight (cielo/suelo) y DirectionalLight (sol/luna)
 * con parámetros derivados de AtmosphereParams del DayNightCycleService.
 *
 * @see PLAN-3D-Refinado.md - FASE 4: Scene Components (MVP)
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useDayNightCycle } from '../../Hooks/useDayNightCycle'

/**
 * Iluminación de la ciudad
 *
 * @param position - Posición del DirectionalLight (sol/luna)
 * @param castShadow - Si proyecta sombras (default: false para rendimiento)
 */
export function CityLighting({
  position = [100, 200, 100],
  castShadow = false,
}: {
  position?: [number, number, number]
  castShadow?: boolean
}) {
  const hemisphereLightRef = useRef<THREE.HemisphereLight>(null)
  const directionalLightRef = useRef<THREE.DirectionalLight>(null)

  const { atmosphereParams } = useDayNightCycle()

  // Actualizar iluminación según ciclo día/noche
  useFrame(() => {
    if (hemisphereLightRef.current) {
      hemisphereLightRef.current.color.set(atmosphereParams.skyColor)
      hemisphereLightRef.current.groundColor.set(atmosphereParams.groundColor)
      hemisphereLightRef.current.intensity = atmosphereParams.hemisphereIntensity
    }

    if (directionalLightRef.current) {
      directionalLightRef.current.color.set(atmosphereParams.sunColor)
      directionalLightRef.current.intensity = atmosphereParams.sunIntensity
    }
  })

  return (
    <>
      {/* Luz hemisférica: simula cielo y suelo */}
      <hemisphereLight
        ref={hemisphereLightRef}
        args={[
          atmosphereParams.skyColor,
          atmosphereParams.groundColor,
          atmosphereParams.hemisphereIntensity,
        ]}
      />

      {/* Luz direccional: sol/luna */}
      <directionalLight
        ref={directionalLightRef}
        position={position}
        intensity={atmosphereParams.sunIntensity}
        color={atmosphereParams.sunColor}
        castShadow={castShadow}
        {...(castShadow
          ? {
              'shadow-mapSize-width': 2048,
              'shadow-mapSize-height': 2048,
              'shadow-camera-far': 1000,
              'shadow-camera-left': -500,
              'shadow-camera-right': 500,
              'shadow-camera-top': 500,
              'shadow-camera-bottom': -500,
            }
          : {})}
      />
    </>
  )
}