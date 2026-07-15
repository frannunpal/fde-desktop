import { describe, it, expect, beforeEach } from 'vitest';
import {
  useOnboardingStore,
  isTourCompleted,
  markTourCompleted,
  resetTourCompleted,
} from './onboardingStore';

const MOCK_STEPS = [
  { id: '[data-testid="hero"]', title: 'Hero', content: 'Welcome' },
  { id: '[data-testid="skills"]', title: 'Skills', content: 'Tech skills' },
];

describe('onboardingStore', () => {
  beforeEach(() => {
    useOnboardingStore.setState({ steps: {} });
    localStorage.clear();
  });

  it('should register steps for an app', () => {
    useOnboardingStore.getState().registerSteps('welcome', MOCK_STEPS);
    const steps = useOnboardingStore.getState().getSteps('welcome');
    expect(steps).toHaveLength(2);
    expect(steps[0].title).toBe('Hero');
  });

  it('should unregister steps for an app', () => {
    useOnboardingStore.getState().registerSteps('welcome', MOCK_STEPS);
    useOnboardingStore.getState().unregisterSteps('welcome');
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(false);
  });

  it('should detect if an app has steps', () => {
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(false);
    useOnboardingStore.getState().registerSteps('welcome', MOCK_STEPS);
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(true);
  });

  it('should return empty array for apps without steps', () => {
    expect(useOnboardingStore.getState().getSteps('unknown')).toEqual([]);
  });

  it('should update steps for an app', () => {
    useOnboardingStore.getState().registerSteps('welcome', MOCK_STEPS);
    const updated = [{ id: '[data-testid="new"]', title: 'Updated', content: 'New content' }];
    useOnboardingStore.getState().updateSteps('welcome', updated);
    expect(useOnboardingStore.getState().getSteps('welcome')).toHaveLength(1);
    expect(useOnboardingStore.getState().getSteps('welcome')[0].title).toBe('Updated');
  });

  it('should mark a tour as completed and persist to localStorage', () => {
    markTourCompleted('welcome');
    expect(isTourCompleted('welcome')).toBe(true);
    expect(isTourCompleted('other')).toBe(false);
  });

  it('should reset a completed tour', () => {
    markTourCompleted('welcome');
    expect(isTourCompleted('welcome')).toBe(true);
    resetTourCompleted('welcome');
    expect(isTourCompleted('welcome')).toBe(false);
  });

  it('should handle multiple apps independently', () => {
    useOnboardingStore.getState().registerSteps('app1', MOCK_STEPS);
    useOnboardingStore
      .getState()
      .registerSteps('app2', [{ id: '#section', title: 'Section', content: 'Desc' }]);

    expect(useOnboardingStore.getState().getSteps('app1')).toHaveLength(2);
    expect(useOnboardingStore.getState().getSteps('app2')).toHaveLength(1);

    useOnboardingStore.getState().unregisterSteps('app1');
    expect(useOnboardingStore.getState().hasSteps('app1')).toBe(false);
    expect(useOnboardingStore.getState().hasSteps('app2')).toBe(true);
  });

  it('should persist completed tours to localStorage', () => {
    markTourCompleted('welcome');
    markTourCompleted('settings');
    const stored = JSON.parse(localStorage.getItem('fde-desktop:onboarding-completed') || '[]');
    expect(stored).toContain('welcome');
    expect(stored).toContain('settings');
  });

  it('should not duplicate completed tours', () => {
    markTourCompleted('welcome');
    markTourCompleted('welcome');
    const stored = JSON.parse(localStorage.getItem('fde-desktop:onboarding-completed') || '[]');
    expect(stored.filter((id: string) => id === 'welcome')).toHaveLength(1);
  });

  // --- autoStartTour ---

  it('autoStartTour starts as null', () => {
    expect(useOnboardingStore.getState().autoStartTour).toBeNull();
  });

  it('requestAutoStartTour sets the appId', () => {
    useOnboardingStore.getState().requestAutoStartTour('welcome');
    expect(useOnboardingStore.getState().autoStartTour).toBe('welcome');
  });

  it('consumeAutoStartTour returns the appId and resets to null', () => {
    useOnboardingStore.getState().requestAutoStartTour('settings');
    const consumed = useOnboardingStore.getState().consumeAutoStartTour();
    expect(consumed).toBe('settings');
    expect(useOnboardingStore.getState().autoStartTour).toBeNull();
  });

  it('consumeAutoStartTour returns null when nothing is set', () => {
    expect(useOnboardingStore.getState().consumeAutoStartTour()).toBeNull();
    expect(useOnboardingStore.getState().autoStartTour).toBeNull();
  });

  it('autoStartTour is independent from steps state', () => {
    useOnboardingStore.getState().registerSteps('welcome', MOCK_STEPS);
    useOnboardingStore.getState().requestAutoStartTour('welcome');
    expect(useOnboardingStore.getState().autoStartTour).toBe('welcome');
    expect(useOnboardingStore.getState().getSteps('welcome')).toHaveLength(2);
    // Consuming doesn't affect steps
    useOnboardingStore.getState().consumeAutoStartTour();
    expect(useOnboardingStore.getState().getSteps('welcome')).toHaveLength(2);
  });
});
