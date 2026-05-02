/**
 * SimpleSky - Cielo simple usando @react-three/drei
 *
 * Fallback temporal mientras investigamos por qué @takram/three-atmosphere
 * no renderiza el cielo.
 *
 * Usa <Stars> y <Sky> de drei para un cielo básico pero funcional.
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { Sky, Stars } from '@react-three/drei'
import { useDayNightCycle } from '../../Hooks/useDayNightCycle'

/**
 * Props para SimpleSky
 */
export interface SimpleSkyProps {
  /** Posición del sol [x, y, z] */
  sunPosition?: [number, number, number]
}

/**
 * Cielo simple con Stars y Sky de drei
 *
 * Este componente provee:
 * - <Sky>: Cielo con scattering atmosférico básico
 * - <Stars>: Campo de estrellas (solo de noche)
 */
export function SimpleSky({ sunPosition }: SimpleSkyProps) {
  const { timeOfDay, isDay } = useDayNightCycle()

  // Calcular posición del sol basada en timeOfDay si no se proporciona
  // timeOfDay 0-24, 6=sunrise, 12=noon, 18=sunset
  const defaultSunPosition: [number, number, number] = (() => {
    // Simular arco solar: 6am (0°), 12pm (90°), 6pm (180°)
    const hour = timeOfDay
    let altitude = 0
    let azimuth = 0

    if (hour >= 6 && hour <= 18) {
      // Día: sol sube y baja
      const progress = (hour - 6) / 12 // 0 a 1 durante el día
      altitude = Math.sin(progress * Math.PI) * 100 // 0 a 100 a 0
      azimuth = progress * 200 - 100 // -100 a 100
    } else {
      // Noche: sol bajo el horizonte
      altitude = -10
      azimuth = 0
    }

    return [azimuth, altitude, 50]
  })()

  const position = sunPosition ?? defaultSunPosition

  // Mostrar estrellas cuando es de noche
  const showStars = !isDay

  return (
    <>
      {/* Cielo con scattering atmosférico */}
      <Sky
        distance={450000}
        sunPosition={position}
        inclination={0.5}
        azimuth={0.25}
        rayleigh={0.5}
      />

      {/* Estrellas de noche */}
      {showStars && (
        <Stars
          radius={100}
          depth={50}
          count={5000}
          factor={4}
          saturation={0}
          fade
          speed={1}
        />
      )}
    </>
  )
}

/**
 * Notas de implementación:
 *
 * 1. <Sky> de drei:
 *    - Provee scattering atmosférico básico
 *    - distance: radio de la esfera del cielo (450000 es el default)
 *    - sunPosition: posición del sol [x, y, z]
 *    - rayleigh: intensidad del scattering (0.5 = menos dispersión)
 *
 * 2. <Stars> de drei:
 *    - Campo de estrellas procedurales
 *    - radius: radio de la esfera de estrellas
 *    - depth: profundidad del campo
 *    - count: número de estrellas
 *    - factor: tamaño de las estrellas
 *
 * 3. Alternativa temporal:
 *    - Mientras Takram Atmosphere no funciona, este componente
 *      provee un cielo funcional básico
 *    - Después podemos volver a Takram cuando entendamos el problema
 */