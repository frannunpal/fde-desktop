/**
 * DeckGLMap — 3D City Rendering with Deck.gl + MapLibre GL
 *
 * Uses Zustand store directly (no Redux needed).
 * Renders buildings as 3D extruded polygons, plus roads, parks, coastline, river.
 * Generation is handled by DeckGLScene3D via useMapGeneration hook.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeckGL } from '@deck.gl/react';
import { GeoJsonLayer } from '@deck.gl/layers';
import { AmbientLight, _SunLight as SunLight, LightingEffect } from '@deck.gl/core';
import { PostProcessEffect } from '@deck.gl/core';
import { _StatsWidget } from '@deck.gl/widgets';
import { vignette } from '@luma.gl/effects';
import { Map } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import '@deck.gl/widgets/stylesheet.css';

type PickingInfo = any;

import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import {
  buildingsToGeoJson,
  roadsToGeoJson,
  parksToGeoJson,
  riverToGeoJson,
  seaPolygonToGeoJson,
} from '../../../Infrastructure/Adapters/GeoJsonAdapter';
import { sunCalculationService } from '../../../Application/UseCases/SunCalculationService';

// MapLibre style — OpenFreeMap (free, no CORS issues)
// Available: positron, bright, liberty, dark, fiord
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

// Tomelloso, Spain default coordinates
const DEFAULT_COORDS = { lat: 39.17, lon: -3.02 };

// ============================================================================
// Types
// ============================================================================

interface BuildingFeatureProperties {
  buildingId: string;
  height: number;
  roofType: string;
  color: string;
  neighbourhoodId: string | null;
  name: string;
  area: number;
}

// ============================================================================
// Hex color to RGB array for deck.gl
// ============================================================================

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [200, 169, 110];
}

// ============================================================================
// View State
// ============================================================================

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

function getInitialViewState(geoCoords: { lat: number; lon: number } | null): ViewState {
  const coords = geoCoords ?? DEFAULT_COORDS;
  return {
    longitude: coords.lon,
    latitude: coords.lat,
    zoom: 14,
    pitch: 45,
    bearing: 0,
  };
}

// ============================================================================
// Main Component
// ============================================================================

export function DeckGLMap() {
  // === Zustand store ===
  const buildings = useCitiesStore(s => s.buildings);
  const mapData = useCitiesStore(s => s.mapData);
  const geoCoordinates = useCitiesStore(s => s.geoCoordinates);
  const generationStatus = useCitiesStore(s => s.generation.status);
  const generationPhase = useCitiesStore(s => s.generation.phase);
  const generationProgress = useCitiesStore(s => s.generation.progress);
  const seed = useCitiesStore(s => s.seed);
  const timeOfDay = useCitiesStore(s => s.timeOfDay);

  // === Local state ===
  const [viewState, setViewState] = useState<ViewState>(() => getInitialViewState(geoCoordinates));
  const [tooltip, setTooltip] = useState<BuildingFeatureProperties | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // === Update view state when geoCoordinates change (after city generation) ===
  useEffect(() => {
    if (geoCoordinates && mapLoaded) {
      console.log('[DeckGLMap] Moving camera to generated coordinates:', geoCoordinates);
      setViewState({
        longitude: geoCoordinates.lon,
        latitude: geoCoordinates.lat,
        zoom: 14,
        pitch: 45,
        bearing: 0,
      });
    }
  }, [geoCoordinates, mapLoaded]);

  // === Compute center ===
  const center = useMemo(() => geoCoordinates ?? DEFAULT_COORDS, [geoCoordinates]);

  // === Convert data to GeoJSON ===
  const geoJsonData = useMemo(() => {
    if (buildings.length === 0 && (!mapData || mapData.parks.length === 0)) {
      return null;
    }

    return {
      buildings: buildings.length > 0 ? buildingsToGeoJson(buildings, center) : null,
      roads: mapData ? roadsToGeoJson(mapData.roads, center) : null,
      parks: mapData && mapData.parks.length > 0 ? parksToGeoJson(mapData.parks, center) : null,
      river:
        mapData && mapData.riverPolygon.length > 0
          ? riverToGeoJson(mapData.riverPolygon, center)
          : null,
      seaPolygon:
        mapData && mapData.seaPolygon.length > 0
          ? seaPolygonToGeoJson(mapData.seaPolygon, center)
          : null,
    };
  }, [buildings, mapData, center]);

  // === Create effects (lighting + post-processing) ===
  const effects = useMemo(() => {
    const now = new Date();
    const coords = geoCoordinates ?? { lat: 39.4699, lon: -0.3763 };
    const sunPosition = sunCalculationService.getPosition(coords, now);
    const isNight = !sunCalculationService.isDay(sunPosition.altitude);

    // Crear luces basadas en la hora
    const ambientIntensity = isNight ? 0.15 : 0.5;
    const sunIntensity = isNight ? 0.0 : 1.2;

    const ambientLight = new AmbientLight({ color: [255, 255, 255], intensity: ambientIntensity });
    const sunLight = new SunLight({ timestamp: now.getTime(), intensity: sunIntensity });

    const lightingEffect = new LightingEffect({ ambientLight, sunLight });

    // Post-processing con luma.gl - Vignette para profundidad cinematográfica
    // params: size (0=center, 1=edge), amount (0=no effect, 1=max darkening)
    const vignetteEffect = new PostProcessEffect(vignette, { amount: 0.4 });

    return [lightingEffect, vignetteEffect];
  }, [geoCoordinates, timeOfDay]);

  // === Create layers ===
  const layers = useMemo(() => {
    if (!geoJsonData) return [];

    const allLayers = [];

    // --- River (water) layer ---
    if (geoJsonData.river && geoJsonData.river.features.length > 0) {
      allLayers.push(
        new GeoJsonLayer({
          id: 'river-layer',
          data: geoJsonData.river,
          extruded: false,
          filled: true,
          stroked: false,
          getFillColor: [30, 120, 200, 180], // blue water
        }),
      );
    }

    // --- Parks layer ---
    if (geoJsonData.parks && geoJsonData.parks.features.length > 0) {
      allLayers.push(
        new GeoJsonLayer({
          id: 'parks-layer',
          data: geoJsonData.parks,
          extruded: false,
          filled: true,
          stroked: true,
          getFillColor: [80, 160, 80, 150], // green parks
          getLineColor: [50, 120, 50, 200],
          lineWidthScale: 1,
          pickable: true,
        }),
      );
    }

    // --- Roads layer (below buildings) ---
    if (geoJsonData.roads && geoJsonData.roads.features.length > 0) {
      allLayers.push(
        new GeoJsonLayer({
          id: 'roads-main-layer',
          data: geoJsonData.roads,
          extruded: false,
          filled: false,
          stroked: true,
          getLineColor: (f: any) => {
            const type = f.properties?.type;
            if (type === 'main-road') return [60, 60, 60, 255] as [number, number, number, number];
            if (type === 'major-road') return [80, 80, 80, 230] as [number, number, number, number];
            return [100, 100, 100, 200] as [number, number, number, number];
          },
          getLineWidth: (f: any) => {
            const type = f.properties?.type;
            if (type === 'main-road') return 8;
            if (type === 'major-road') return 5;
            return 3;
          },
          lineWidthUnits: 'pixels',
        }),
      );
    }

    // --- Sea polygon / ground plane (city boundary) ---
    if (geoJsonData.seaPolygon && geoJsonData.seaPolygon.features.length > 0) {
      allLayers.push(
        new GeoJsonLayer({
          id: 'sea-polygon-layer',
          data: geoJsonData.seaPolygon,
          extruded: false,
          filled: true,
          stroked: true,
          getFillColor: [30, 120, 200, 180], // blue water (same as river)
          getLineColor: [20, 80, 160, 255], // slightly darker blue border
          lineWidthScale: 2,
        }),
      );
    }

    // --- Buildings layer (on top) ---
    if (geoJsonData.buildings && geoJsonData.buildings.features.length > 0) {
      allLayers.push(
        new GeoJsonLayer({
          id: 'buildings-layer',
          data: geoJsonData.buildings,
          extruded: true,
          filled: true,
          stroked: true,
          wireframe: false,

          getElevation: (f: any) => (f.properties?.height ?? 10) as number,

          getFillColor: (f: any): [number, number, number, number] => {
            const color = f.properties?.color ?? '#c9a96e';
            return [...hexToRgb(color), 255];
          },

          getLineColor: [80, 80, 80, 200] as [number, number, number, number],
          lineWidthScale: 1,
          pickable: true,

          onClick: (info: PickingInfo) => {
            if (info.object) {
              console.log('[DeckGLMap] clicked:', info.object.properties);
            }
          },
          onHover: (info: PickingInfo) => {
            if (info.object) {
              setTooltip((info.object.properties as BuildingFeatureProperties) ?? null);
            } else {
              setTooltip(null);
            }
          },

          material: {
            ambient: 0.4,
            diffuse: 0.6,
            shininess: 32,
            specularColor: [60, 64, 70],
          },
        }),
      );
    }

    return allLayers;
  }, [geoJsonData, timeOfDay, geoCoordinates]);

  // === Handle view state changes ===
  const onViewStateChange = useCallback(
    ({ viewState: newViewState }: { viewState: Record<string, unknown> }) => {
      setViewState(newViewState as unknown as ViewState);
    },
    [],
  );

  // === Tooltip rendering ===
  const getTooltip = useCallback(({ object }: PickingInfo) => {
    if (!object || !object.properties) return null;
    const p = object.properties as BuildingFeatureProperties;
    // Only show tooltip for buildings with expected properties
    if (!p.buildingId || p.height === undefined) return null;
    return {
      html: `
          <div style="padding: 8px; font-family: sans-serif; font-size: 12px;">
            <strong>${p.buildingId}</strong><br/>
            Height: ${p.height.toFixed(1)}m<br/>
            Roof: ${p.roofType}<br/>
            Area: ${p.area}m²
          </div>
        `,
      style: {
        backgroundColor: 'rgba(30, 30, 40, 0.9)',
        color: '#fff',
        borderRadius: '4px',
        border: '1px solid #555',
      },
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <DeckGL
        initialViewState={viewState}
        controller={true}
        layers={mapLoaded ? layers : []}
        effects={effects}
        onViewStateChange={onViewStateChange}
        getTooltip={getTooltip}
        widgets={useMemo(
          () => [
            new _StatsWidget({
              type: 'deck',
              placement: 'bottom-left',
              initialExpanded: false,
              framesPerUpdate: 30,
            }),
          ],
          [],
        )}
      >
        <Map
          mapStyle={MAP_STYLE}
          onLoad={() => {
            console.log('[DeckGLMap] MapLibre style loaded');
            setMapLoaded(true);
          }}
        />
      </DeckGL>

      {/* Loading indicator */}
      {!mapLoaded && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#fff',
            fontFamily: 'sans-serif',
          }}
        >
          Loading map...
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(30, 30, 40, 0.9)',
            color: '#fff',
            padding: '8px 12px',
            borderRadius: '4px',
            fontSize: '12px',
            fontFamily: 'sans-serif',
            pointerEvents: 'none',
            zIndex: 1000,
          }}
        >
          <strong>{tooltip.buildingId}</strong>
          <br />
          Height: {tooltip.height.toFixed(1)}m | Roof: {tooltip.roofType}
        </div>
      )}

      {/* Status overlay */}
      {generationStatus === 'generating' && (
        <div
          style={{
            position: 'absolute',
            bottom: 20,
            left: 20,
            background: 'rgba(30, 30, 40, 0.85)',
            color: '#fff',
            padding: '12px 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ marginBottom: 4 }}>
            {generationPhase}: {(generationProgress * 100).toFixed(0)}%
          </div>
          <div
            style={{
              width: 150,
              height: 4,
              background: '#444',
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${generationProgress * 100}%`,
                height: '100%',
                background: '#4CAF50',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Seed indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          right: 10,
          background: 'rgba(30, 30, 40, 0.7)',
          color: '#aaa',
          padding: '4px 8px',
          borderRadius: '4px',
          fontSize: '11px',
          fontFamily: 'monospace',
        }}
      >
        seed: {seed}
      </div>
    </div>
  );
}
