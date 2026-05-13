import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useRegisterOnboarding } from './useRegisterOnboarding';
import { useOnboardingStore } from '../stores/onboardingStore';

const MOCK_STEPS = [
  { id: '[data-testid="hero"]', title: 'Hero', content: 'Welcome' },
];

describe('useRegisterOnboarding', () => {
  beforeEach(() => {
    useOnboardingStore.setState({ steps: {} });
  });

  it('should register steps for the given appId', () => {
    renderHook(() => useRegisterOnboarding('welcome', MOCK_STEPS));
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(true);
    expect(useOnboardingStore.getState().getSteps('welcome')).toHaveLength(1);
  });

  it('should not register when steps array is empty', () => {
    renderHook(() => useRegisterOnboarding('welcome', []));
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(false);
  });

  it('should unregister steps on unmount', () => {
    const { unmount } = renderHook(() => useRegisterOnboarding('welcome', MOCK_STEPS));
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(true);

    unmount();
    expect(useOnboardingStore.getState().hasSteps('welcome')).toBe(false);
  });

  it('should update steps when they change', () => {
    const { rerender } = renderHook(
      ({ steps }) => useRegisterOnboarding('welcome', steps),
      { initialProps: { steps: MOCK_STEPS } },
    );

    const newSteps = [
      { id: '#new-section', title: 'Updated', content: 'Changed' },
    ];
    rerender({ steps: newSteps });

    expect(useOnboardingStore.getState().getSteps('welcome')).toHaveLength(1);
    expect(useOnboardingStore.getState().getSteps('welcome')[0].title).toBe('Updated');
  });

  it('should handle multiple different appIds independently', () => {
    renderHook(() => useRegisterOnboarding('app1', MOCK_STEPS));
    renderHook(() => useRegisterOnboarding('app2', [
      { id: '#section', title: 'Section', content: 'Desc' },
    ]));

    expect(useOnboardingStore.getState().hasSteps('app1')).toBe(true);
    expect(useOnboardingStore.getState().hasSteps('app2')).toBe(true);
    expect(useOnboardingStore.getState().getSteps('app1')).toHaveLength(1);
    expect(useOnboardingStore.getState().getSteps('app2')).toHaveLength(1);
  });
});
