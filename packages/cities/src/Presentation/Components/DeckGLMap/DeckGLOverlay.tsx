/**
 * DeckGLOverlay — deck.gl canvas integrated into Mapbox via MapboxOverlay (IControl)
 *
 * Acts as the entry point for all future deck.gl layers (ScatterplotLayer, ArcLayer, etc.).
 * Pass layers as a prop; the overlay calls setProps on every render so React controls updates.
 *
 * Stats widget is intentionally absent — FPS is handled by the native StatsControl in useMapboxControls.
 */

import { useEffect } from 'react';
import { useControl } from 'react-map-gl/mapbox';
import { MapboxOverlay } from '@deck.gl/mapbox';
import type { Effect, LayersList, Widget } from '@deck.gl/core';
import { Viewport, MapView } from '@deck.gl/core';
import '@deck.gl/widgets/stylesheet.css';
import './deckglWidgets.css';
import { scanMapRef } from '../../Hooks/useScannerTime';

// PROJECTION_MODE constants (not exported from @deck.gl/core index)
const WEB_MERCATOR = 1;
const WEB_MERCATOR_AUTO_OFFSET = 4;

// Fix known deck.gl bug: projectionMode switches between WEB_MERCATOR and
// WEB_MERCATOR_AUTO_OFFSET at zoom 12 (viewport.ts getter), causing a visible
// jump in GeoJsonLayer rendering. Force WEB_MERCATOR_AUTO_OFFSET at all zoom
// levels for consistent rendering.
// The getter is on Viewport.prototype (parent class), inherited by WebMercatorViewport.
const desc = Object.getOwnPropertyDescriptor(Viewport.prototype, 'projectionMode');
if (desc?.get) {
  Object.defineProperty(Viewport.prototype, 'projectionMode', {
    get() {
      if (this.isGeospatial) {
        return WEB_MERCATOR_AUTO_OFFSET;
      }
      return WEB_MERCATOR;
    },
    configurable: true,
  });
}

const MAPBOX_VIEW_ID = 'mapbox';
const stableMapView = new MapView({ id: MAPBOX_VIEW_ID });

interface Props {
  layers?: LayersList;
  effects?: Effect[];
  widgets?: Widget[];
  shadows?: boolean;
  onClick?: (info: { object?: unknown; layer?: unknown }) => void;
  /** When true, the Mapbox map has loaded and deck.gl overlay should be ready for ref wiring. */
  mapLoaded?: boolean;
}

export function DeckGLOverlay({
  layers = [],
  effects = [],
  widgets = [],
  shadows = false,
  onClick,
  mapLoaded = false,
}: Props) {
  const overlay = useControl<MapboxOverlay>(
    () =>
      new MapboxOverlay({
        interleaved: false,
        views: stableMapView as any,
        widgets,
        shadows,
      } as any),
  );
  overlay.setProps({ layers, effects, widgets, shadows, onClick } as any);

  // Wire up scanMapRef so the scanner RAF loop can trigger deck.redraw() directly.
  // This runs in child-effect order (before DeckGLScene3D effects), ensuring
  // scanMapRef is populated before useScannerTime checks it.
  // Depends on mapLoaded because _deck on MapboxOverlay is set asynchronously
  // after the map loads — without this, the effect only runs once on mount,
  // and if _deck isn't ready yet, scanMapRef stays null forever.
  useEffect(() => {
    if (!mapLoaded) return;
    const deck = (overlay as any)._deck as { redraw(reason?: string): void } | undefined;
    if (deck) {
      scanMapRef.current = { triggerRepaint: () => deck.redraw('scanner') };
      return () => {
        scanMapRef.current = null;
      };
    }
  }, [overlay, mapLoaded]);

  // Fix margin on the overlay container — Mapbox controls default to 10px margin
  useEffect(() => {
    const canvas = overlay.getCanvas();
    if (!canvas) return;
    const container = canvas.parentElement;
    if (!container) return;
    container.style.margin = '0';
    // Mount-only: we only need to fix the initial container margin.
    // Deps omitted intentionally — the canvas ref is stable and we don't re-run on container changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
