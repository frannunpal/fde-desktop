/**
 * useRegisterOnboarding — Hook for apps to register their tour steps
 *
 * Call this at the top level of any app component that has an onboarding.json.
 * The hook automatically unregisters when the app unmounts.
 */
import { useEffect } from 'react';
import { useOnboardingStore } from '../stores/onboardingStore';
import type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';

export function useRegisterOnboarding(
  appId: string,
  steps: OnboardingTourStep[]
): void {
  const registerSteps = useOnboardingStore(s => s.registerSteps);
  const unregisterSteps = useOnboardingStore(s => s.unregisterSteps);

  useEffect(() => {
    if (steps.length > 0) {
      registerSteps(appId, steps);
    }
    return () => {
      unregisterSteps(appId);
    };
  }, [appId, steps, registerSteps, unregisterSteps]);
}
