/**
 * DayNightSky - Atmospheric sky driven by the day/night cycle hook.
 *
 * Uses Three.js Sky (Preetham model) with parameters interpolated from
 * DayNightCycleService. Stars appear when the sun is below the horizon.
 */

import { Sky, Stars } from '@react-three/drei';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';

export function DayNightSky() {
  const { atmosphereParams, sunPosition, isSunBelowHorizon } = useDayNightCycle();

  return (
    <>
      <Sky
        distance={450000}
        sunPosition={sunPosition}
        turbidity={atmosphereParams.turbidity}
        rayleigh={atmosphereParams.rayleigh}
        mieCoefficient={atmosphereParams.mieCoefficient}
        mieDirectionalG={atmosphereParams.mieDirectionalG}
      />

      {isSunBelowHorizon && (
        <Stars
          radius={2000}
          depth={500}
          count={5000}
          factor={6}
          saturation={0.5}
          fade
          speed={0.5}
        />
      )}
    </>
  );
}
