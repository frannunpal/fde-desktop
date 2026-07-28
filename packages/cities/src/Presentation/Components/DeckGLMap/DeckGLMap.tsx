/**
 * DeckGLMap — Stateless map component (props in, render out)
 *
 * Renders a Mapbox GL JS map with a deck.gl overlay on top.
 * All data (layers, effects, viewState, handlers) must be passed as props.
 * No internal Zustand/hook subscriptions — this is a pure presentation component.
 */

import type { LayersList, Effect } from '@deck.gl/core';
import { Map } from 'react-map-gl/mapbox';
import type { ViewStateChangeEvent } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css';

import { DeckGLOverlay } from './DeckGLOverlay';
import './buildingFilterControl.css';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

// ============================================================================
// Props
// ============================================================================

export interface DeckGLMapProps {
  /** deck.gl layers to render on top of the map */
  layers: LayersList;
  /** deck.gl effects (lighting, shadows, post-processing) */
  effects: Effect[];
  /** Current camera position */
  viewState: {
    longitude: number;
    latitude: number;
    zoom: number;
    pitch: number;
    bearing: number;
  };
  /** Called when the user moves/rotates/zooms the map */
  onViewStateChange: (evt: ViewStateChangeEvent) => void;
  /** Called when the Mapbox map instance has loaded */
  onLoad?: (e: { target: any }) => void;
  /** Click handler forwarded to the deck.gl overlay (building selection/deselection) */
  onClick?: (info: { object?: unknown; layer?: unknown }) => void;
  /** Mapbox style URL or ID */
  mapStyle: string;
  /** Children rendered inside the <Map> component alongside <DeckGLOverlay> */
  children?: React.ReactNode;
  /** Whether the Mapbox map has finished loading; forwarded to DeckGLOverlay for scanMapRef wiring. */
  mapLoaded?: boolean;
}

// ============================================================================
// Component
// ============================================================================

export function DeckGLMap({
  layers,
  effects,
  viewState,
  onViewStateChange,
  onLoad,
  mapLoaded,
  onClick,
  mapStyle,
  children,
}: DeckGLMapProps) {
  return (
    <Map
      initialViewState={viewState}
      onMove={onViewStateChange}
      onLoad={onLoad}
      mapStyle={mapStyle}
      mapboxAccessToken={MAPBOX_TOKEN}
      style={{ width: '100%', height: '100%' }}
    >
      <DeckGLOverlay layers={layers} effects={effects} onClick={onClick} mapLoaded={mapLoaded} />
      {children}
    </Map>
  );
}
