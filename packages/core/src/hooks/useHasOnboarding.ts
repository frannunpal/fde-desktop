/**
 * useHasOnboarding — Hook for Window to check if an app has tour steps
 *
 * Returns true if the given appId has registered tour steps.
 * Used by Window to decide whether to show the Tour / Edit Tour buttons.
 *
 * NOTE: useOnboardingSteps returns the raw steps from the store (or undefined).
 * Returns undefined if no steps are registered — this is intentional to
 * keep the reference stable and avoid infinite re-render loops.
 * Consumers must handle the undefined case.
 */
import { useOnboardingStore } from '../stores/onboardingStore';
import type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';

export function useHasOnboarding(appId: string): boolean {
  return useOnboardingStore(s => s.hasSteps(appId));
}

export function useOnboardingSteps(appId: string): OnboardingTourStep[] | undefined {
  return useOnboardingStore(s => s.steps[appId]);
}
