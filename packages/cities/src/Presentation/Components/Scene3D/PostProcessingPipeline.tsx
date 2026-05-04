/**
 * PostProcessingPipeline - Dynamic post-processing component
 *
 * All parameters come from the flat citiesStore (not from store.render).
 * This ensures that Theatre.js can control them bidirectionally:
 * - Theatre OFF: useDayNightCycle does NOT touch these — they stay at their default/store values
 * - Theatre ON: useTheatreRender updates these flat fields; this component reads them directly
 *
 * @see docs/plans/render-state-unification.md
 */

import { EffectComposer, Bloom, Vignette, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { SMAAPreset } from 'postprocessing';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// Map string preset names to ToneMappingMode enum values
const TONE_MAPPING_MODE_MAP: Record<string, ToneMappingMode> = {
  LINEAR: ToneMappingMode.LINEAR,
  REINHARD: ToneMappingMode.REINHARD,
  REINHARD2: ToneMappingMode.REINHARD2,
  REINHARD2_ADAPTIVE: ToneMappingMode.REINHARD2_ADAPTIVE,
  UNCHARTED2: ToneMappingMode.UNCHARTED2,
  OPTIMIZED_CINEON: ToneMappingMode.OPTIMIZED_CINEON,
  CINEON: ToneMappingMode.CINEON,
  ACES_FILMIC: ToneMappingMode.ACES_FILMIC,
  AGX: ToneMappingMode.AGX,
  NEUTRAL: ToneMappingMode.NEUTRAL,
};

// Map string preset names to SMAA enum values
const SMAA_PRESET_MAP: Record<string, SMAAPreset> = {
  LOW: SMAAPreset.LOW,
  MEDIUM: SMAAPreset.MEDIUM,
  HIGH: SMAAPreset.HIGH,
  ULTRA: SMAAPreset.ULTRA,
};

export function PostProcessingPipeline() {
  // Read all post-processing parameters directly from the flat store
  const toneMappingMode = useCitiesStore(s => s.toneMappingMode);
  const toneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const toneMappingWhitePoint = useCitiesStore(s => s.toneMappingWhitePoint);
  const bloomIntensity = useCitiesStore(s => s.bloomIntensity);
  const bloomThreshold = useCitiesStore(s => s.bloomThreshold);
  const bloomRadius = useCitiesStore(s => s.bloomRadius);
  const bloomLuminanceSmoothing = useCitiesStore(s => s.bloomLuminanceSmoothing);
  const bloomMipmapBlur = useCitiesStore(s => s.bloomMipmapBlur);
  const vignetteIntensity = useCitiesStore(s => s.vignetteIntensity);
  const vignetteOffset = useCitiesStore(s => s.vignetteOffset);
  const smaaEnabled = useCitiesStore(s => s.smaaEnabled);
  const smaaPreset = useCitiesStore(s => s.smaaPreset);

  const resolvedToneMapping = TONE_MAPPING_MODE_MAP[toneMappingMode] ?? ToneMappingMode.ACES_FILMIC;
  const resolvedSmaaPreset = SMAA_PRESET_MAP[smaaPreset] ?? SMAAPreset.MEDIUM;

  const effects: React.ReactElement[] = [];
  if (smaaEnabled) effects.push(<SMAA preset={resolvedSmaaPreset} />);

  return (
    <EffectComposer multisampling={0} {...effects}>
      <ToneMapping
        mode={resolvedToneMapping}
        exposure={toneMappingExposure}
        whitePoint={toneMappingWhitePoint}
      />
      <Bloom
        intensity={bloomIntensity}
        luminanceThreshold={bloomThreshold}
        luminanceSmoothing={bloomLuminanceSmoothing}
        mipmapBlur={bloomMipmapBlur}
        radius={bloomRadius}
      />
      <Vignette darkness={vignetteIntensity} offset={vignetteOffset} />
    </EffectComposer>
  );
}
