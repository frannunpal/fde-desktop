/**
 * SceneBackground - Dynamic background color for the scene
 *
 * Sets the WebGL clear color based on time of day. This provides a base
 * color that the Sky shader blends with, ensuring the sky never appears
 * washed out or too dark.
 *
 * Day: Light blue (#87CEEB)
 * Dawn/Dusk: Warm orange/pink
 * Night: Dark blue/black
 *
 * ALL parameters come from store.render which is the single source of truth:
 * - Theatre OFF: useDayNightCycle updates store.render
 * - Theatre ON: useTheatreRender updates store.render
 *
 * @see docs/plans/render-state-unification.md
 */

import { Color } from 'three';
import { useRenderState } from '../../Hooks/useRenderState';
import { useFrame } from '@react-three/fiber';

/**
 * Background colors for each time period
 */
const BACKGROUND_COLORS = {
  night: new Color('#0a0a18'),
  'astronomical-dawn': new Color('#0a0a18'),
  'blue-hour': new Color('#1a2233'),
  'golden-hour': new Color('#ff7744'),
  morning: new Color('#87CEEB'),
  midday: new Color('#87CEEB'),
  afternoon: new Color('#87CEEB'),
  'golden-hour-evening': new Color('#ff6633'),
  dusk: new Color('#1a1533'),
} as const;

/**
 * SceneBackground component
 *
 * Uses useFrame to update the background color every frame based on
 * the current atmosphere params. This ensures smooth transitions.
 */
export function SceneBackground() {
  const render = useRenderState();

  useFrame(({ gl }) => {
    const phase = render.phase as keyof typeof BACKGROUND_COLORS;
    const targetColor = BACKGROUND_COLORS[phase] || BACKGROUND_COLORS.midday;

    // Interpolate current clear color towards target for smooth transitions
    const currentColor = gl.getClearColor(new Color());
    currentColor.lerp(targetColor, 0.02); // Slow lerp for smoothness
    gl.setClearColor(currentColor);
  });

  return null;
}
