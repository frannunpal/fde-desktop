/**
 * CssEffectsOverlay — Renders CSS-based post-processing effects
 * (vignette, tone-mapping) as a series of absolutely-positioned
 * overlay divs on top of the map canvas.
 *
 * Each effect from the scene graph pipeline produces a React.CSSProperties
 * object that is applied to a <div>. The overlay pointer-events: none
 * ensures map interactions pass through.
 */

import { memo } from 'react';
import type { CssEffect } from '../../SceneGraph/types';

interface CssEffectsOverlayProps {
  effects: CssEffect[];
}

export const CssEffectsOverlay = memo(function CssEffectsOverlay({
  effects,
}: CssEffectsOverlayProps) {
  if (effects.length === 0) return null;

  return (
    <>
      {effects.map(fx => (
        <div key={fx.key} style={fx.style} />
      ))}
    </>
  );
});
