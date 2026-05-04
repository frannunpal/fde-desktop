/**
 * DebugScene - Debug component for 3D scene data
 *
 * Logs scene data to console for debugging.
 */

import { useEffect } from 'react';
import { useSceneData3D } from '../../Hooks/useSceneData3D';
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

export function DebugScene() {
  const mapData = useCitiesStore(s => s.mapData);
  const { isReady, buildings } = useSceneData3D();
  const { isInitialized, bounds, centerOffset, cameraPosition } = useSceneCoordinator();

  useEffect(() => {
    if (isReady && isInitialized) {
      console.log('=== DEBUG 3D SCENE ===');
      console.log('mapData:', {
        coastline: mapData?.coastline?.length,
        seaPolygon: mapData?.seaPolygon?.length,
        riverPolygon: mapData?.riverPolygon?.length,
        parks: mapData?.parks?.length,
        roads: mapData?.roads
          ? {
              main: mapData.roads.main?.length,
              major: mapData.roads.major?.length,
              minor: mapData.roads.minor?.length,
            }
          : null,
      });
      console.log('bounds:', bounds);
      console.log('centerOffset:', centerOffset);
      console.log('cameraPosition:', cameraPosition);
      console.log('buildings count:', buildings.length);
      console.log('======================');
    }
  }, [isReady, isInitialized, mapData, bounds, centerOffset, cameraPosition, buildings.length]);

  return null;
}
