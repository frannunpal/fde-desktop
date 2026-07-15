/**
 * onboardingStore — Zustand store for onboarding tour state
 *
 * Tracks which steps each app has registered, and which tours
 * have been completed (persisted to localStorage).
 */
import { create } from 'zustand';
import type { OnboardingTourStep } from '@gfazioli/mantine-onboarding-tour';

export interface OnboardingState {
  /** Steps registered per app (appId → steps[]) */
  steps: Record<string, OnboardingTourStep[]>;

  /** Register tour steps for an app */
  registerSteps: (appId: string, steps: OnboardingTourStep[]) => void;

  /** Unregister tour steps (called when app unmounts) */
  unregisterSteps: (appId: string) => void;

  /** Check if an app has onboarding */
  hasSteps: (appId: string) => boolean;

  /** Get steps for an app */
  getSteps: (appId: string) => OnboardingTourStep[];

  /** Update steps for an app (from editor) */
  updateSteps: (appId: string, steps: OnboardingTourStep[]) => void;

  /** AppId of the tour that should auto-start. Set by external triggers (e.g. notification click). */
  autoStartTour: string | null;

  /** Request a tour to auto-start for the given app */
  requestAutoStartTour: (appId: string) => void;

  /** Consume and reset the autoStartTour flag. Returns the appId that was set. */
  consumeAutoStartTour: () => string | null;
}

const ONBOARDING_KEY = 'fde-desktop:onboarding-completed';

export const useOnboardingStore = create<OnboardingState>()((set, get) => ({
  steps: {},
  autoStartTour: null,

  registerSteps: (appId, steps) =>
    set(state => ({
      steps: { ...state.steps, [appId]: steps },
    })),

  unregisterSteps: appId =>
    set(state => {
      const { [appId]: _, ...rest } = state.steps;
      return { steps: rest };
    }),

  hasSteps: appId => appId in get().steps,

  getSteps: appId => get().steps[appId] ?? [],

  updateSteps: (appId, steps) =>
    set(state => ({
      steps: { ...state.steps, [appId]: steps },
    })),

  requestAutoStartTour: appId => set({ autoStartTour: appId }),

  consumeAutoStartTour: () => {
    const current = get().autoStartTour;
    if (current !== null) {
      set({ autoStartTour: null });
    }
    return current;
  },
}));

// --- Persisted completed tours ---

export function getCompletedTours(): string[] {
  try {
    const raw = localStorage.getItem(ONBOARDING_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function markTourCompleted(appId: string): void {
  try {
    const completed = getCompletedTours();
    if (!completed.includes(appId)) {
      completed.push(appId);
      localStorage.setItem(ONBOARDING_KEY, JSON.stringify(completed));
    }
  } catch {
    // Silently fail
  }
}

export function isTourCompleted(appId: string): boolean {
  return getCompletedTours().includes(appId);
}

export function resetTourCompleted(appId: string): void {
  try {
    const completed = getCompletedTours().filter(id => id !== appId);
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(completed));
  } catch {
    // Silently fail
  }
}
