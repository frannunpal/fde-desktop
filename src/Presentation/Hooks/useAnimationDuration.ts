import { useSettingsStore } from '@presentation/Store/settingsStore';
import {
  createWindowVariants,
  createPanelVariants,
  createMinimizeVariant,
  createRestoreVariant,
  createMaximizeTransition,
  createEaseIn,
  createEaseOut,
} from '@/Shared/Constants/Animations';

export const useAnimationDuration = () => {
  const animationDuration = useSettingsStore(state => state.animationDuration);

  return {
    duration: animationDuration,
    windowVariants: createWindowVariants(animationDuration),
    panelVariants: createPanelVariants(animationDuration),
    minimizeVariant: createMinimizeVariant(0.3),
    restoreVariant: createRestoreVariant(0.3),
    maximizeTransition: createMaximizeTransition(0.25),
    easeIn: createEaseIn(animationDuration),
    easeOut: createEaseOut(animationDuration),
  };
};
