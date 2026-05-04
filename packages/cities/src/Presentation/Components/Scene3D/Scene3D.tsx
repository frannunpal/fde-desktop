/**
 * Scene3D - Componente principal que compone toda la escena 3D
 *
 * Integra:
 * - CityTerrain: Suelo con parks, water, coastline
 * - CityRoads: Carreteras como ribbons
 * - CityBuildings: Edificios con ExtrudeGeometry
 * - DebugStats: Panel de rendimiento (toggle Ctrl+Shift+S)
 * - OrientationGizmo: Gizmo de ejes en esquina
 *
 * @see PLAN-3D-Refinado.md - FASE 6: Post-Processing & Polish
 */

import { CityTerrain } from './CityTerrain';
import { CityRoads } from './CityRoads';
import { CityBuildings } from './CityBuildings';
import { DayNightSky } from './DayNightSky';
import { CityLighting } from './CityLighting';
import { PostProcessingPipeline } from './PostProcessingPipeline';
import { DebugStats } from './DebugStats';
import { OrientationGizmo } from './OrientationGizmo';

/**
 * Props para Scene3D
 */
export interface Scene3DProps {
  /** Mostrar debug stats */
  showStats?: boolean;
  /** Mostrar gizmo de orientación */
  showGizmo?: boolean;
}

/**
 * Componente principal de la escena 3D
 *
 * Compone todos los elementos de la ciudad.
 */
export function Scene3D({ showStats = false, showGizmo = true }: Scene3DProps) {
  return (
    <>
      {/* Cielo y estrellas dinámicos */}
      <DayNightSky />

      {/* Iluminación dinámica (hemisfera + sol + niebla) */}
      <CityLighting />

      {/* Terreno (suelo, parques, agua) */}
      <CityTerrain />

      {/* Carreteras */}
      <CityRoads />

      {/* Edificios */}
      <CityBuildings />

      {/* Post-procesado (bloom, vignette, SMAA) */}
      <PostProcessingPipeline />

      {/* Debug overlay */}
      <DebugStats show={showStats} />

      {/* Gizmo de orientación */}
      {showGizmo && <OrientationGizmo alignment="bottom-right" margin={[80, 80]} />}
    </>
  );
}

/**
 * Arquitectura de componentes:
 *
 * MapCanvas3D (Canvas wrapper)
 *   └── Scene3D (compositor)
 *       ├── CityTerrain
 *       ├── CityRoads
 *       ├── CityBuildings
 *       ├── DebugStats (toggle Ctrl+Shift+S)
 *       └── OrientationGizmo
 */
