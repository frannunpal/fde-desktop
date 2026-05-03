/**
 * PostProcessingPipeline - Dynamic post-processing driven by the day/night cycle.
 *
 * Bloom intensity and threshold change with the time of day: subtle during daylight,
 * intense at night to make city lights glow. SMAA handles anti-aliasing.
 * The structure is open for adding GodRays during golden hour in the future.
 */

import { EffectComposer, Bloom, Vignette, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';

export function PostProcessingPipeline() {
  const { atmosphereParams, isNight } = useDayNightCycle();

  // EffectComposer disables the renderer's toneMapping during its pass.
  // ToneMapping effect re-applies ACESFilmic inside the composer's pipeline.
  // Bloom intensity zeroed during daytime — bright sky would bleed white otherwise.
  const bloomIntensity = isNight ? atmosphereParams.bloomIntensity : 0;

  return (
    <EffectComposer multisampling={0}>
      <SMAA />
      <Bloom
        intensity={bloomIntensity}
        luminanceThreshold={atmosphereParams.bloomThreshold}
        luminanceSmoothing={0.9}
        mipmapBlur
        radius={atmosphereParams.bloomRadius}
      />
      <Vignette
        darkness={atmosphereParams.vignetteIntensity}
        offset={0.3}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
