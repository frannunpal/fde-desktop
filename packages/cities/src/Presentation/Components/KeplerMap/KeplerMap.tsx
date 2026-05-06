/**
 * KeplerMap — Lee buildings del Redux store y los renderiza en kepler.gl
 *
 * Usa addDataToMap para inyectar GeoJSON cuando buildings cambian.
 * La generación se maneja externamente via useMapGenerationRedux().
 */

import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useRef } from 'react';
import { KeplerGl as KeplerGlMemo } from '@kepler.gl/components';
const KeplerGl = (KeplerGlMemo as any).type || KeplerGlMemo;
import { addDataToMap } from '@kepler.gl/actions';
import { buildingsToGeoJson } from '../../../Infrastructure/Adapters/KeplerDataAdapter';
import type { RootState } from '../../../Infrastructure/Store';

const DEFAULT_CENTER = { lat: 39.68, lon: -0.28 };

export function KeplerMap() {
  const dispatch = useDispatch();
  const buildings = useSelector((s: RootState) => s.cities.buildings);
  const seed = useSelector((s: RootState) => s.cities.seed);
  const status = useSelector((s: RootState) => s.cities.generation.status);
  const lastSeed = useRef<string | null>(null);

  useEffect(() => {
    if (status !== 'done') return;
    if (buildings.length === 0) return;
    if (lastSeed.current === seed) return;

    const geoJson = buildingsToGeoJson(buildings, DEFAULT_CENTER);

    dispatch(
      addDataToMap({
        datasets: [{
          info: { label: seed, id: 'buildings' },
          data: geoJson as any,
        }],
        options: { centerMap: true, readOnly: false },
        config: {
          mapStyle: { styleType: 'dark' },
          visState: {
            layers: [{
              id: 'buildings-3d',
              type: 'geojson' as any,
              config: {
                dataId: 'buildings',
                label: 'Buildings 3D',
                columns: { geojson: '_geojson' } as any,
                isVisible: true,
                visConfig: {
                  extruded: true,
                  wireframe: false,
                  elevationScale: 3,
                  filled: true,
                  stroked: true,
                } as any,
              } as any,
            }],
          },
        },
      } as any),
    );

    lastSeed.current = seed;
  }, [status, buildings.length, seed, dispatch]);

  return (
    <KeplerGl
      id="cities-kepler"
      mapboxApiAccessToken=""
      width={window.innerWidth}
      height={window.innerHeight}
    />
  );
}
