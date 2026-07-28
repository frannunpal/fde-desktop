import { useEffect, useRef } from 'react';

const ORBIT_DEG_PER_SECOND = 8;
// dragstart = left-button drag (pan), rotatestart/pitchstart = right-button drag.
// Using drag-start events (not mousedown) so a plain click still reaches the deck.gl onClick handler.
const USER_INPUT_EVENTS = [
  'dragstart',
  'rotatestart',
  'pitchstart',
  'touchstart',
  'wheel',
  'dblclick',
] as const;

/**
 * useOrbitCamera — slowly rotates the camera around the current target when active.
 *
 * Activates when `active` is true and the map instance is available.
 * Waits for the map's `moveend` event before starting the orbit loop, so a
 * preceding flyTo animation completes before orbit begins.
 * Automatically deactivates (calling `onUserInteraction`) when the user
 * touches the map via mouse, touch, or wheel — returning control to them.
 */
export function useOrbitCamera(
  mapInstance: unknown,
  active: boolean,
  onUserInteraction: () => void,
): void {
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const onUserInteractionRef = useRef(onUserInteraction);

  useEffect(() => {
    onUserInteractionRef.current = onUserInteraction;
  });

  useEffect(() => {
    const map = mapInstance as any;
    if (!map || !active) return;

    let cancelled = false;

    const handleUserInput = () => {
      if (cancelled) return;
      cancelled = true;
      onUserInteractionRef.current();
    };

    for (const event of USER_INPUT_EVENTS) {
      map.on(event, handleUserInput);
    }

    const tick = (time: number) => {
      if (cancelled) return;
      if (lastTimeRef.current !== null) {
        const dt = (time - lastTimeRef.current) / 1000;
        const currentBearing = map.getBearing() as number;
        map.easeTo({
          bearing: currentBearing + ORBIT_DEG_PER_SECOND * dt,
          duration: 0,
          easing: (t: number) => t,
        });
      }
      lastTimeRef.current = time;
      rafRef.current = requestAnimationFrame(tick);
    };

    const startOrbit = () => {
      if (!cancelled) rafRef.current = requestAnimationFrame(tick);
    };

    // Wait for any in-progress camera animation (e.g. flyTo) to finish before
    // starting the orbit loop. If the map is already idle, moveend fires immediately.
    if (map.isMoving?.()) {
      map.once('moveend', startOrbit);
    } else {
      startOrbit();
    }

    return () => {
      cancelled = true;
      map.off('moveend', startOrbit);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTimeRef.current = null;
      for (const event of USER_INPUT_EVENTS) {
        map.off(event, handleUserInput);
      }
    };
  }, [mapInstance, active]);
}
