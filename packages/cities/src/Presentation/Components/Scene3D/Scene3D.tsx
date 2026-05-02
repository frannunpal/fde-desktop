/**
 * Scene3D - Componente principal que compone toda la escena 3D
 *
 * Integra:
 * - AtmospherePipeline: Cielo, estrellas, luces atmosféricas (Takram)
 * - PostProcessingPipeline: N8AO, Bloom, Vignette, SMAA, Dithering
 * - CityTerrain: Suelo con parks, water, coastline
 * - CityRoads: Carreteras como ribbons
 * - CityBuildings: Edificios con ExtrudeGeometry
 * - DebugStats: Panel de rendimiento (toggle Ctrl+Shift+S)
 * - OrientationGizmo: Gizmo de ejes en esquina
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { AtmospherePipeline } from './AtmospherePipeline'
import { SimpleSky } from './SimpleSky'
// import { PostProcessingPipeline } from './PostProcessingPipeline' // TODO: Re-habilitar cuando fondo funcione
import { CityTerrain } from './CityTerrain'
import { CityRoads } from './CityRoads'
import { CityBuildings } from './CityBuildings'
import { DebugStats } from './DebugStats'
import { OrientationGizmo } from './OrientationGizmo'

/**
 * Props para Scene3D
 */
export interface Scene3DProps {
  /** Habilitar efectos de post-procesamiento */
  enablePostProcessing?: boolean
  /** Habilitar N8AO (ambient occlusion) */
  enableAO?: boolean
  /** Habilitar Bloom */
  enableBloom?: boolean
  /** Habilitar Vignette */
  enableVignette?: boolean
  /** Habilitar SMAA */
  enableSMAA?: boolean
  /** Habilitar Dithering */
  enableDithering?: boolean
  /** Mostrar debug stats */
  showStats?: boolean
  /** Mostrar gizmo de orientación */
  showGizmo?: boolean
  /** Fecha/hora para el ciclo día/noche */
  date?: Date
  /** Usar cielo avanzado Takram (true) o simple drei (false) */
  useAdvancedAtmosphere?: boolean
}

/**
 * Componente principal de la escena 3D
 *
 * Compone todos los elementos de la ciudad con efectos de post-procesamiento.
 */
export function Scene3D({
  enablePostProcessing: _enablePostProcessing = true,
  enableAO: _enableAO = true,
  enableBloom: _enableBloom = true,
  enableVignette: _enableVignette = true,
  enableSMAA: _enableSMAA = true,
  enableDithering: _enableDithering = true,
  showStats = false,
  showGizmo = true,
  date,
  useAdvancedAtmosphere = false, // Fallback a SimpleSky por defecto
}: Scene3DProps) {
  return (
    <>
      {/* Pipeline atmosférico: SimpleSky (fallback) o Takram (avanzado) */}
      {useAdvancedAtmosphere ? (
        <AtmospherePipeline date={date} cityPosition={[0, 0, 0]} />
      ) : (
        <>
          {/* Cielo simple con drei Sky */}
          <SimpleSky />
          
          {/* Luces de respaldo */}
          <ambientLight intensity={0.4} />
          <directionalLight
            position={[100, 200, 100]}
            intensity={0.8}
            color="#fff5e6"
          />
        </>
      )}

      {/* Terreno (suelo, parques, agua) */}
      <CityTerrain />

      {/* Carreteras */}
      <CityRoads />

      {/* Edificios */}
      <CityBuildings />

      {/* Pipeline de post-procesamiento - TEMPORALMENTE DESHABILITADO para debug de cielo */}
      {/* TODO: Re-habilitar cuando Background funcione con EffectComposer */}
      {/* {enablePostProcessing && (
        <PostProcessingPipeline
          enableAO={enableAO}
          enableBloom={enableBloom}
          enableVignette={enableVignette}
          enableSMAA={enableSMAA}
          enableDithering={enableDithering}
        />
      )} */}

      {/* Debug overlay */}
      <DebugStats show={showStats} />

      {/* Gizmo de orientación */}
      {showGizmo && <OrientationGizmo alignment="bottom-right" margin={[80, 80]} />}
    </>
  )
}

/**
 * Arquitectura de componentes:
 *
 * MapCanvas3D (Canvas wrapper)
 *   └── Scene3D (compositor)
 *       ├── AtmospherePipeline (Takram)
 *       │   ├── Atmosphere (context provider)
 *       │   ├── Sky (Bruneton scattering)
 *       │   ├── Stars (noche)
 *       │   ├── SunLight (físico)
 *       │   └── SkyLight (hemisférico)
 *       ├── CityTerrain
 *       ├── CityRoads
 *       ├── CityBuildings
 *       ├── PostProcessingPipeline
 *       │   ├── NormalPass
 *       │   ├── N8AO
 *       │   ├── Bloom
 *       │   ├── Vignette
 *       │   ├── SMAA
 *       │   └── Dithering
 *       ├── DebugStats (toggle Ctrl+Shift+S)
 *       └── OrientationGizmo
 */