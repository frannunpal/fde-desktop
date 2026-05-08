/**
 * useTheatreAnimation — Playback/animation hook for CitiesTheatre
 *
 * Manages timeOfDay animation via requestAnimationFrame.
 * Provides play/pause/reset controls that update the citiesStore.
 * Reads current timeOfDay from the store and advances it when playing.
 */

import { useCallback, useRef, useState, useEffect } from 'react';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

const DAY_DURATION_MS = 60_000; // 1 real second = 1 in-app minute (60x speed)
const FRAME_INTERVAL_MS = 16; // ~60fps

export function useTheatreAnimation() {
  const timeOfDay = useCitiesStore(s => s.timeOfDay);
  const setUseRealTime = useCitiesStore(s => s.setUseRealTime);
  const setTimeOfDay = useCitiesStore(s => s.setTimeOfDay);

  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(false);
  const animationRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const tickRef = useRef<((timestamp: number) => void) | null>(null);

  const tick = useCallback(
    (timestamp: number) => {
      if (!isPlayingRef.current) return;

      const elapsed = timestamp - lastFrameTimeRef.current;
      if (elapsed >= FRAME_INTERVAL_MS) {
        lastFrameTimeRef.current = timestamp - (elapsed % FRAME_INTERVAL_MS);

        const state = useCitiesStore.getState();
        const currentTime = state.timeOfDay;
        const newTime = (currentTime + (FRAME_INTERVAL_MS / DAY_DURATION_MS) * 24) % 24;
        setTimeOfDay(newTime);
      }

      animationRef.current = requestAnimationFrame((t: number) => tickRef.current?.(t));
    },
    [setTimeOfDay],
  );

  // Keep tickRef in sync with latest tick callback
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const play = useCallback(() => {
    if (isPlayingRef.current) return;

    isPlayingRef.current = true;
    setIsPlaying(true);
    lastFrameTimeRef.current = performance.now();
    animationRef.current = requestAnimationFrame((t: number) => tickRef.current?.(t));
    setUseRealTime(false); // Pause real-time clock while animating
  }, [setUseRealTime]);

  const pause = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    pause();
    setTimeOfDay(12); // Reset to midday
    setUseRealTime(true); // Resume real-time clock
  }, [pause, setTimeOfDay, setUseRealTime]);

  return {
    isPlaying,
    timeOfDay,
    play,
    pause,
    reset,
  };
}
