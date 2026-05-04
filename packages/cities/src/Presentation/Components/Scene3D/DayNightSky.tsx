/**
 * DayNightSky - Atmospheric sky component
 *
 * Uses @react-three/drei Sky component (Preetham model).
 * Stars and sky parameters come from the flat citiesStore, controlled
 * by Theatre.js when the editor is active.
 *
 * @see docs/plans/render-state-unification.md
 */

import { Sky, Stars } from '@react-three/drei';
import { useMemo } from 'react';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { useRenderState } from '../../Hooks/useRenderState';

export function DayNightSky() {
  const render = useRenderState();

  // Stars and sky params from flat store (Theatre.js controlled)
  const skyDistance = useCitiesStore(s => s.skyDistance);
  const starsRadius = useCitiesStore(s => s.starsRadius);
  const starsDepth = useCitiesStore(s => s.starsDepth);
  const starsCount = useCitiesStore(s => s.starsCount);
  const starsFactor = useCitiesStore(s => s.starsFactor);
  const starsSaturation = useCitiesStore(s => s.starsSaturation);
  const starsSpeed = useCitiesStore(s => s.starsSpeed);
  const starsFade = useCitiesStore(s => s.starsFade);

  // Stars visible when isNight (sun below horizon)
  const showStars = render.isNight;

  // Sky parameters come directly from store.render
  const skyParams = useMemo(
    () => ({
      turbidity: render.turbidity,
      rayleigh: render.rayleigh,
      mieCoefficient: render.mieCoefficient,
      mieDirectionalG: render.mieDirectionalG,
    }),
    [render.turbidity, render.rayleigh, render.mieCoefficient, render.mieDirectionalG],
  );

  return (
    <>
      <Sky
        distance={skyDistance}
        sunPosition={render.sunPosition}
        turbidity={skyParams.turbidity}
        rayleigh={skyParams.rayleigh}
        mieCoefficient={skyParams.mieCoefficient}
        mieDirectionalG={skyParams.mieDirectionalG}
      />

      {showStars && (
        <Stars
          radius={starsRadius}
          depth={starsDepth}
          count={starsCount}
          factor={starsFactor}
          saturation={starsSaturation}
          fade={starsFade}
          speed={starsSpeed}
        />
      )}
    </>
  );
}
