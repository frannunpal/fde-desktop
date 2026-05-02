/**
 * DayNightSky - Cielo dinámico día/noche
 *
 * Usa el componente Sky de drei para el cielo atmosférico y
 * Stars de Takram para las estrellas (solo de noche).
 *
 * @see PLAN-3D-Refinado.md - FASE 4: Scene Components (MVP)
 */

import { Sky, Stars } from '@react-three/drei'
import { useDayNightCycle } from '../../Hooks/useDayNightCycle'
import { isSunBelowHorizon } from '../../Hooks/useDayNightCycle'

/**
 * Cielo dinámico con estrellas condicionales
 *
 * @param sunPosition - Posición del sol [x, y, z] en world space
 */
export function DayNightSky({
  sunPosition = [0, 100, -100],
}: {
  sunPosition?: [number, number, number]
}) {
  const { atmosphereParams, timeOfDay } = useDayNightCycle()
  const showStars = isSunBelowHorizon(timeOfDay)

  return (
    <>
      {/* Cielo atmosférico Bruneton-style */}
      <Sky
        distance={450000}
        sunPosition={sunPosition}
        inclination={0.5}
        azimuth={0.25}
        rayleigh={atmosphereParams.rayleigh}
        turbidity={atmosphereParams.turbidity}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
      />

      {/* Estrellas (solo de noche) */}
      {showStars && (
        <Stars
          radius={300}
          depth={100}
          count={5000}
          factor={4}
          saturation={0.5}
          fade
          speed={0.5}
        />
      )}
    </>
  )
}