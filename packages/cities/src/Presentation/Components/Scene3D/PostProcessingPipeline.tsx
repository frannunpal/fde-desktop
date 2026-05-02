/**
 * PostProcessingPipeline - Efectos de post-procesamiento para Cities 3D
 *
 * Implementa el pipeline completo de efectos:
 * - Bloom: Brillo para ventanas y farolas
 * - Vignette: Oscurecimiento de bordes
 * - SMAA: Anti-aliasing (reemplaza hardware AA)
 *
 * NOTA: N8AO, Dithering, y LensFlare están deshabilitados temporalmente
 * por errores WebGL de glBlitFramebuffer.
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { Fragment, useMemo } from 'react';
import type { ReactElement } from 'react';
import { EffectComposer, Bloom, Vignette, SMAA } from '@react-three/postprocessing';
import { useDayNightCycle } from '../../Hooks/useDayNightCycle';

/**
 * Props para PostProcessingPipeline
 */
export interface PostProcessingPipelineProps {
  /** Habilitar Bloom (default: true) */
  enableBloom?: boolean;
  /** Habilitar Vignette (default: true) */
  enableVignette?: boolean;
  /** Habilitar SMAA (default: true) */
  enableSMAA?: boolean;
}

/**
 * Pipeline de post-procesamiento completo
 *
 * Usa EffectComposer de @react-three/postprocessing con efectos en orden:
 * 1. Bloom (brillo para luces nocturnas)
 * 2. Vignette (oscurecimiento de bordes)
 * 3. SMAA (anti-aliasing)
 *
 * NOTA: N8AO, Dithering y LensFlare causan errores WebGL de glBlitFramebuffer.
 * TODO: Investigar cuando se habiliten stencil buffers correctamente.
 */
export function PostProcessingPipeline({
  enableBloom = true,
  enableVignette = true,
  enableSMAA = true,
}: PostProcessingPipelineProps) {
  const { atmosphereParams } = useDayNightCycle();

  // Parámetros derivados del ciclo día/noche
  const bloomParams = useMemo(
    () => ({
      intensity: atmosphereParams.bloomIntensity,
      luminanceThreshold: atmosphereParams.bloomThreshold,
      luminanceSmoothing: 0.9,
      mipmapBlur: true,
      radius: atmosphereParams.bloomRadius,
    }),
    [
      atmosphereParams.bloomIntensity,
      atmosphereParams.bloomThreshold,
      atmosphereParams.bloomRadius,
    ],
  );

  // Vignette con valores fijos (no depende de day/night cycle)
  const vignetteParams = useMemo(
    () => ({
      offset: 0.3, // Efecto sutil desde el centro
      darkness: 0.5, // Oscuridad moderada
    }),
    [],
  );

  // Crear array de efectos como ReactElement[]
  const effects = useMemo(() => {
    const result: ReactElement[] = [];

    // Bloom - Brillo para luces nocturnas y ventanas
    if (enableBloom) {
      result.push(
        <Bloom
          key="bloom"
          intensity={bloomParams.intensity}
          luminanceThreshold={bloomParams.luminanceThreshold}
          luminanceSmoothing={bloomParams.luminanceSmoothing}
          mipmapBlur={bloomParams.mipmapBlur}
          radius={bloomParams.radius}
        />,
      );
    }

    // Vignette - Oscurecimiento de bordes
    if (enableVignette) {
      result.push(
        <Vignette
          key="vignette"
          offset={vignetteParams.offset}
          darkness={vignetteParams.darkness}
        />,
      );
    }

    // SMAA - Anti-aliasing post-procesado
    if (enableSMAA) {
      result.push(<SMAA key="smaa" preset="high" />);
    }

    return result;
  }, [enableBloom, enableVignette, enableSMAA, bloomParams, vignetteParams]);

  // Solo renderizar EffectComposer si hay efectos
  if (effects.length === 0) {
    return null;
  }

  // EffectComposer solo acepta Element | Element[] (no ReactNode[])
  // Usamos Fragment para envolver el array correctamente
  return (
    <EffectComposer enableNormalPass={false}>
      <Fragment>{effects}</Fragment>
    </EffectComposer>
  );
}

/**
 * Notas de implementación:
 *
 * 1. N8AO (DESHABILITADO):
 *    - Causa errores WebGL: glBlitFramebuffer stencil buffer mismatch
 *    - Requiere NormalPass que conflicta con EffectComposer
 *    - TODO: Investigar configuración de stencil buffers
 *
 * 2. Bloom:
 *    - bloomIntensity varía con ciclo día/noche (0.05 día, 1.5 noche)
 *    - bloomThreshold define qué tan brillante debe ser para bloom
 *    - mipmapBlur=true para calidad (más costoso pero mejor resultado)
 *
 * 3. Vignette:
 *    - offset=0.3 (efecto sutil desde el centro)
 *    - darkness=0.5 (oscuridad moderada)
 *
 * 4. SMAA:
 *    - preset="high" para buena calidad sin impacto excesivo
 *    - Requiere antialias: false en Canvas (ya configurado)
 *
 * 5. Dithering (DESHABILITADO):
 *    - Causa errores WebGL similares a N8AO
 *    - TODO: Investigar cuando se resuelva el issue de framebuffer
 *
 * 6. LensFlare (DESHABILITADO):
 *    - También causa errores WebGL
 *    - Sincronizado con posición del sol desde Atmosphere context
 *
 * Orden de efectos:
 * - El orden en EffectComposer importa
 * - Bloom primero (en luces brillantes)
 * - Vignette (tocando la imagen final)
 * - SMAA (anti-aliasing final)
 */
