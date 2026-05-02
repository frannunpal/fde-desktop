/**
 * AtmospherePipeline - Pipeline atmosférico completo con Takram
 *
 * Implementa el sistema de cielo brunetoniano + estrellas + iluminación
 * física usando @takram/three-atmosphere.
 *
 * Reemplaza DayNightSky y CityLighting con componentes Takram físicamente correctos.
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { useMemo, useRef, useEffect } from 'react'
import { Atmosphere, Sky, SunLight, SkyLight, Stars, type AtmosphereApi } from '@takram/three-atmosphere/r3f'
import { useDayNightCycle, isSunBelowHorizon } from '../../Hooks/useDayNightCycle'
import { useLocalAtmosphereMatrix } from '../../Hooks/useLocalAtmosphereMatrix'

/**
 * Props para AtmospherePipeline
 */
export interface AtmospherePipelineProps {
  /** Fecha/hora para cálculo solar. Si no se proporciona, usa timeOfDay del store */
  date?: Date
  /** Posición de la ciudad en coordenadas world [x, y, z] */
  cityPosition?: [number, number, number]
  /** Latitud de la ciudad para cálculo solar preciso */
  latitude?: number
  /** Longitud de la ciudad para cálculo solar preciso */
  longitude?: number
}

/**
 * Pipeline atmosférico completo usando Takram Atmosphere
 *
 * Este componente provee:
 * - <Atmosphere>: Context provider con precomputed textures
 * - <Sky>: Cielo brunetoniano físicamente correcto
 * - <Stars>: Campo de estrellas (solo de noche)
 * - <SunLight>: Luz solar direccional física
 * - <SkyLight>: Luz hemisférica atmosférica
 */
export function AtmospherePipeline({
  date: externalDate,
  cityPosition = [0, 0, 0],
  latitude = 39.86,  // Sagunto, España (por defecto)
  longitude = -0.26,
}: AtmospherePipelineProps) {
  const { timeOfDay, isDay } = useDayNightCycle()
  
  // Ref for Atmosphere API to set transient states
  const atmosphereRef = useRef<AtmosphereApi>(null)
  
  // Compute worldToECEFMatrix from geographic coordinates
  const { worldToECEFMatrix } = useLocalAtmosphereMatrix(longitude, latitude)

  // Crear fecha basada en timeOfDay si no se proporciona externalDate
  const currentDate = useMemo(() => {
    if (externalDate) return externalDate

    // Crear fecha con timeOfDay como hora
    const now = new Date()
    const hours = Math.floor(timeOfDay)
    const minutes = Math.floor((timeOfDay % 1) * 60)
    now.setHours(hours, minutes, 0, 0)
    return now
  }, [externalDate, timeOfDay])

  // Mostrar estrellas cuando el sol está bajo el horizonte
  const showStars = !isDay || isSunBelowHorizon(timeOfDay)
  
  // Update Atmosphere transientStates with worldToECEFMatrix
  useEffect(() => {
    if (atmosphereRef.current) {
      atmosphereRef.current.worldToECEFMatrix.copy(worldToECEFMatrix)
    }
  }, [worldToECEFMatrix])

  return (
    <>
      {/* Luz ambiental de respaldo mientras Takram carga */}
      <ambientLight intensity={0.4} />
      
      {/* Luz direccional de respaldo */}
      <directionalLight
        position={[100, 200, 100]}
        intensity={0.8}
        color="#fff5e6"
      />

      <Atmosphere
        ref={atmosphereRef}
        date={currentDate}
        correctAltitude={false} // Sistema local Y-up, no ECEF
      >
        {/* Cielo Bruneton con scattering atmosférico físico */}
        <Sky sun={true} moon={false} />

        {/* Estrellas (solo de noche) */}
        {showStars && <Stars />}

        {/* Luz solar direccional física */}
        <SunLight position={cityPosition} />

        {/* Luz hemisférica atmosférica */}
        <SkyLight />
      </Atmosphere>
    </>
  )
}

/**
 * Notas de implementación:
 *
 * 1. Atmosphere (Context Provider):
 *    - Carga precomputed textures para scattering atmosférico
 *    - Provee contexto a todos los componentes hijos
 *    - correctAltitude={false} porque estamos en sistema local Y-up
 *
 * 2. Sky:
 *    - Renderiza el cielo usando Precomputed Atmospheric Scattering
 *    - Automáticamente responde a la posición del sol desde Atmosphere context
 *    - sun={true} muestra el disco solar
 *    - moon={false} por ahora (se puede habilitar después)
 *
 * 3. Stars:
 *    - Campo de estrellas procedurales
 *    - Visible solo cuando el sol está bajo el horizonte (usando isSunBelowHorizon)
 *
 * 4. SunLight:
 *    - Luz direccional física que sigue la posición del sol
 *    - Intensidad y color calculados automáticamente
 *
 * 5. SkyLight:
 *    - Luz hemisférica (cielo + suelo)
 *    - Color derivado del scattering atmosférico
 *
 * Integración con DayNightCycle:
 * - Usa useDayNightCycle() para obtener timeOfDay del store
 * - Construye Date con timeOfDay como hora del día
 * - Estrellas visibles automáticamente de noche
 */