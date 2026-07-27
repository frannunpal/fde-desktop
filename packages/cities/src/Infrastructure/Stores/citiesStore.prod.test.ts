/**
 * Cities Store — production environment tests
 *
 * Uses a mocked version of isDev to verify that the DEFAULT_STATE
 * uses viewMode='3d-sun' when isDev() returns false.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// =============================================================================
// Mock isDev to return false (production environment)
// =============================================================================
vi.mock('@fde-desktop/fde-core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@fde-desktop/fde-core')>();
  return {
    ...actual,
    isDev: () => false,
  };
});

// =============================================================================
// SUT — imported AFTER mock so it gets the prod default
// =============================================================================
import { useCitiesStore } from './citiesStore';

describe('citiesStore (production)', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  it('should default to 3d-sun viewMode in production', () => {
    const state = useCitiesStore.getState();
    expect(state.viewMode).toBe('3d-sun');
  });

  it('should keep 3d-sun after reset in production', () => {
    useCitiesStore.getState().setViewMode('2d');
    useCitiesStore.getState().reset();
    expect(useCitiesStore.getState().viewMode).toBe('3d-sun');
  });

  it('should still support setting viewMode manually', () => {
    useCitiesStore.getState().setViewMode('2d');
    expect(useCitiesStore.getState().viewMode).toBe('2d');

    useCitiesStore.getState().setViewMode('3d');
    expect(useCitiesStore.getState().viewMode).toBe('3d');
  });

  it('should have default seed regardless of environment', () => {
    expect(useCitiesStore.getState().seed).toBe('default-city');
  });
});
