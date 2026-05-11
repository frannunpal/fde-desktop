import { useCallback, useRef } from 'react';

import hitSound from '../assets/hit.mp3';
import dripSound from '../assets/drip.mp3';
import wistleSound from '../assets/wistle.mp3';
import woodSound from '../assets/wood.mp3';

export const BUILT_IN_SOUNDS: Record<string, string> = {
  hit: hitSound,
  drip: dripSound,
  wistle: wistleSound,
  wood: woodSound,
};

// Shared audio cache across all useSound() instances so that preloaded audio
// in useSoundPreload/SoundSettings is available when useNotifications calls play().
const sharedPreloadCache = new Map<string, HTMLAudioElement>();

export type BuiltInSoundId = keyof typeof BUILT_IN_SOUNDS;

export interface UseSoundReturn {
  /** Play a sound by its ID or custom URL */
  play: (soundIdOrUrl: string, volume?: number) => void;
  /** Stop currently playing sound */
  stop: () => void;
  /** Check if a sound is currently playing */
  isPlaying: () => boolean;
  /** Get list of built-in sound IDs */
  getBuiltInSoundIds: () => string[];
  /** Get display name for a sound ID */
  getSoundDisplayName: (soundId: string) => string;
  /** Preload a sound for instant playback later */
  preload: (soundIdOrUrl: string) => Promise<void>;
  /** Check if a sound is preloaded and ready */
  isLoaded: (soundIdOrUrl: string) => boolean;
}

/**
 * Hook for playing notification sounds.
 * Supports preloading for instant playback without delays.
 *
 * @example
 * const { play, preload, getBuiltInSoundIds } = useSound();
 *
 * // Preload at app start
 * useEffect(() => {
 *   preload('hit');
 * }, []);
 *
 * // Play instantly when needed
 * play('hit', 80); // Play built-in sound at 80% volume
 */
export function useSound(): UseSoundReturn {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentSoundRef = useRef<string | null>(null);

  const getSoundUrl = useCallback((soundIdOrUrl: string): string => {
    return BUILT_IN_SOUNDS[soundIdOrUrl] ?? soundIdOrUrl;
  }, []);

  const preload = useCallback(
    (soundIdOrUrl: string): Promise<void> => {
      const url = getSoundUrl(soundIdOrUrl);

      if (sharedPreloadCache.has(url)) {
        return Promise.resolve();
      }

      return new Promise((resolve, reject) => {
        const audio = new Audio(url);
        audio.preload = 'auto';

        const handleCanPlayThrough = () => {
          sharedPreloadCache.set(url, audio);
          resolve();
        };

        const handleError = () => {
          reject(new Error(`Failed to preload sound: ${url}`));
        };

        audio.addEventListener('canplaythrough', handleCanPlayThrough, { once: true });
        audio.addEventListener('error', handleError, { once: true });
        audio.load();
      });
    },
    [getSoundUrl],
  );

  const isLoaded = useCallback(
    (soundIdOrUrl: string): boolean => {
      const url = getSoundUrl(soundIdOrUrl);
      return sharedPreloadCache.has(url);
    },
    [getSoundUrl],
  );

  const play = useCallback(
    (soundIdOrUrl: string, volume = 100) => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const url = getSoundUrl(soundIdOrUrl);

      const preloaded = sharedPreloadCache.get(url);
      const audio = preloaded ? preloaded : new Audio(url);

      audio.volume = Math.max(0, Math.min(100, volume)) / 100;

      audioRef.current = audio;
      currentSoundRef.current = soundIdOrUrl;

      if (!preloaded) {
        audio.addEventListener(
          'canplaythrough',
          () => {
            sharedPreloadCache.set(url, audio);
          },
          { once: true },
        );
      }

      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch((err: Error) => {
          // Autoplay policy errors are expected before user interaction
          if (err instanceof Error && err.name === 'NotAllowedError') {
            console.debug(
              '[useSound] Audio blocked by autoplay policy - user interaction required',
            );
          } else {
            console.warn('[useSound] Failed to play sound:', err);
          }
        });
      }

      audio.addEventListener(
        'ended',
        () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
            currentSoundRef.current = null;
          }
        },
        { once: true },
      );
    },
    [getSoundUrl],
  );

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      currentSoundRef.current = null;
    }
  }, []);

  const isPlaying = useCallback(() => {
    return audioRef.current !== null && !audioRef.current.paused;
  }, []);

  const getBuiltInSoundIds = useCallback(() => {
    return Object.keys(BUILT_IN_SOUNDS);
  }, []);

  const getSoundDisplayName = useCallback((soundId: string) => {
    if (soundId === 'custom') {
      return 'Custom';
    }
    return soundId.charAt(0).toUpperCase() + soundId.slice(1);
  }, []);

  return {
    play,
    stop,
    isPlaying,
    getBuiltInSoundIds,
    getSoundDisplayName,
    preload,
    isLoaded,
  };
}
