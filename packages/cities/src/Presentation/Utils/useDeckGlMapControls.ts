/**
 * useDeckGlMapControls — deck.gl widget setup extending useMapControls
 *
 * Extends the base useMapControls hook by returning a `widgets` array
 * with deck.gl native widgets instead of Mapbox IControls.
 *
 * Widgets:
 *  - TheatreToggleWidget (top-left) — opens theatre panel
 *  - ZoomWidget (top-left)
 *  - CompassWidget (top-left)
 *  - ScaleWidget (bottom-left, experimental)
 *  - StatsWidget (top-left, experimental)
 *  - GeocoderWidget (top-right, experimental, stub)
 */

import { useMemo } from 'react';

import { ZoomWidget, CompassWidget } from '@deck.gl/widgets';
import { _ScaleWidget as ScaleWidget } from '@deck.gl/widgets';
import { _StatsWidget as StatsWidget } from '@deck.gl/widgets';
import { _GeocoderWidget as GeocoderWidget } from '@deck.gl/widgets';
import type { Widget } from '@deck.gl/core';

import { useMapControls, type UseMapControlsOptions } from './useMapControls';
import { stubGeocoder } from './stubGeocoder';
import { TheatreToggleWidget } from './TheatreToggleWidget';

// ============================================================================
// Types
// ============================================================================

export interface UseDeckGlMapControlsOptions extends UseMapControlsOptions {
  /** Callback when the 🎭 Theatre toggle button is clicked */
  onTheatreToggle?: () => void;
}

// ============================================================================
// Hook
// ============================================================================

export function useDeckGlMapControls(options: UseDeckGlMapControlsOptions) {
  const { onTheatreToggle, ...baseOptions } = options;
  const base = useMapControls(baseOptions);

  const widgets = useMemo<Widget[]>(
    () => [
      new TheatreToggleWidget({ placement: 'top-left', onToggle: onTheatreToggle }),
      new ZoomWidget({ placement: 'top-left' }),
      new CompassWidget({ placement: 'top-left' }),
      new StatsWidget({ placement: 'top-left' }),
      new ScaleWidget({ placement: 'bottom-left' }),
      new GeocoderWidget({ placement: 'top-right', customGeocoder: stubGeocoder }),
    ],
    [onTheatreToggle],
  );

  return {
    ...base,
    widgets,
  };
}
