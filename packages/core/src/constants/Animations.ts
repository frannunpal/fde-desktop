import type { Transition, Variants, TargetAndTransition } from 'framer-motion';

export const ANIMATION_DURATION = 0.3;

export const createEaseIn = (duration: number): Transition => ({
  duration,
  ease: 'easeIn',
});

export const createEaseOut = (duration: number): Transition => ({
  duration,
  ease: 'easeOut',
});

export const createWindowVariants = (duration: number): Variants => ({
  hidden: { opacity: 0, scale: 0.92, y: 12 },
  visible: { opacity: 1, scale: 1, y: 0, transition: createEaseOut(duration) },
  exit: { opacity: 0, scale: 0.92, y: 12, transition: createEaseIn(duration) },
});

export const createPanelVariants = (duration: number) => ({
  initial: { opacity: 0, y: 8, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: createEaseOut(duration) },
  exit: { opacity: 0, y: 8, scale: 0.96, transition: createEaseIn(duration) },
});

export const createMinimizeVariant =
  (duration: number) =>
  (deltaX: number, deltaY: number): TargetAndTransition => ({
    opacity: 0,
    scale: 0.1,
    x: deltaX,
    y: deltaY,
    transition: { duration, ease: [0.4, 0, 1, 1] },
  });

export const createRestoreVariant =
  (duration: number) =>
  (deltaX: number, deltaY: number): TargetAndTransition => ({
    opacity: [0, 1],
    scale: [0.1, 1],
    x: [deltaX, 0],
    y: [deltaY, 0],
    transition: { duration, ease: [0, 0, 0.2, 1] },
  });

export const createMaximizeTransition = (duration: number): Transition => ({
  duration,
  ease: 'easeOut',
});

export const EASE_IN: Transition = { duration: ANIMATION_DURATION, ease: 'easeIn' };
export const EASE_OUT: Transition = { duration: ANIMATION_DURATION, ease: 'easeOut' };

export const windowVariants: Variants = createWindowVariants(ANIMATION_DURATION);

export const panelVariants = createPanelVariants(ANIMATION_DURATION);

export const minimizeVariant = createMinimizeVariant(0.3);

export const restoreVariant = createRestoreVariant(0.3);

export const openVariants = {
  scale: {
    hidden: { opacity: 0, scale: 0.92, y: 12 },
    visible: { opacity: 1, scale: 1, y: 0, transition: EASE_OUT },
  },
  slide: {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: EASE_OUT },
  },
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: EASE_OUT },
  },
} as const;

export const maximizeTransition: Transition = { duration: 0.25, ease: 'easeOut' };

export const randomWindowPosition = (): { x: number; y: number } => ({
  x: 150 + Math.random() * 200,
  y: 80 + Math.random() * 100,
});

export const centerWindowPosition = (
  viewportWidth: number,
  viewportHeight: number,
  windowWidth: number,
  windowHeight: number,
): { x: number; y: number } => ({
  x: Math.round((viewportWidth - windowWidth) / 2),
  y: Math.round((viewportHeight - windowHeight) / 2),
});
