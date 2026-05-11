/**
 * DeckGLOverlay — deck.gl canvas integrated into Mapbox via MapboxOverlay (IControl)
 *
 * Acts as the entry point for all future deck.gl layers (ScatterplotLayer, ArcLayer, etc.).
 * Pass layers as a prop; the overlay calls setProps on every render so React controls updates.
 *
 * Stats widget is intentionally absent — FPS is handled by the native StatsControl in useMapboxControls.
 */

import { useControl } from 'react-map-gl/mapbox';
import { MapboxOverlay } from '@deck.gl/mapbox';
import type { LayersList } from '@deck.gl/core';

interface Props {
  layers?: LayersList;
}

export function DeckGLOverlay({ layers = [] }: Props) {
  const overlay = useControl<MapboxOverlay>(() => new MapboxOverlay({ interleaved: false }));
  overlay.setProps({ layers });
  return null;
}
