/**
 * Debug3D - Debug component for 3D scene data
 *
 * Shows what data is being received by the 3D components.
 */

import { useSceneData3D } from '../../Hooks/useSceneData3D';
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

export function Debug3D() {
  const mapData = useCitiesStore(s => s.mapData);
  const { isReady, buildings, coastline, parks } = useSceneData3D();
  const { isInitialized, bounds, centerOffset } = useSceneCoordinator();

  if (!mapData) {
    return (
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 10,
          background: 'rgba(0,0,0,0.8)',
          color: 'red',
          padding: 10,
          fontSize: 12,
          zIndex: 1000,
        }}
      >
        <div>NO MAP DATA</div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 10,
        left: 10,
        background: 'rgba(0,0,0,0.8)',
        color: 'white',
        padding: 10,
        fontSize: 11,
        zIndex: 1000,
        maxWidth: 300,
      }}
    >
      <div style={{ fontWeight: 'bold', marginBottom: 5 }}>DEBUG 3D</div>
      <div>isReady: {isReady ? 'YES' : 'NO'}</div>
      <div>isInitialized: {isInitialized ? 'YES' : 'NO'}</div>
      <div>buildings: {buildings.length}</div>
      <div>coastline: {coastline?.length ?? 'null'}</div>
      <div>parks: {parks.length}</div>
      {bounds && (
        <>
          <div style={{ marginTop: 5 }}>bounds:</div>
          <div> minX: {bounds.min.x.toFixed(1)}</div>
          <div> maxX: {bounds.max.x.toFixed(1)}</div>
          <div> minZ: {bounds.min.z.toFixed(1)}</div>
          <div> maxZ: {bounds.max.z.toFixed(1)}</div>
        </>
      )}
      <div style={{ marginTop: 5 }}>
        centerOffset: {centerOffset.x.toFixed(1)}, {centerOffset.y.toFixed(1)}
      </div>
      <div style={{ marginTop: 5 }}>mapData.coastline: {mapData.coastline?.length ?? 0} points</div>
      <div>mapData.seaPolygon: {mapData.seaPolygon?.length ?? 0} points</div>
      <div>
        mapData.roads: main={mapData.roads?.main?.length ?? 0}, major=
        {mapData.roads?.major?.length ?? 0}, minor={mapData.roads?.minor?.length ?? 0}
      </div>
    </div>
  );
}
