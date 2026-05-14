/**
 * registerCitiesApp Tests
 *
 * Verifies that menuBarLoader is conditionally included/excluded
 * based on isDev environment detection.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// =============================================================================
// Mock isDev controller — must use vi.hoisted so it exists when vi.mock runs
// =============================================================================
const mockIsDev = vi.hoisted(() => vi.fn());

vi.mock('@fde-desktop/fde-core', async importOriginal => {
  const actual = await importOriginal<typeof import('@fde-desktop/fde-core')>();
  return {
    ...actual,
    isDev: mockIsDev,
  };
});

// =============================================================================
// SUT
// =============================================================================
import type { AppRegistryEntry } from '@fde-desktop/fde-core';
import { getCitiesAppRegistry, registerCitiesApp } from './registerCitiesApp';

describe('getCitiesAppRegistry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('in development environment (isDev = true)', () => {
    it('should include menuBarLoader when isDev returns true', () => {
      mockIsDev.mockReturnValue(true);
      const registry = getCitiesAppRegistry();
      expect(registry.menuBarLoader).toBeDefined();
    });

    it('menuBarLoader should be a function returning a promise (dynamic import)', () => {
      mockIsDev.mockReturnValue(true);
      const registry = getCitiesAppRegistry();
      const result = registry.menuBarLoader!();
      expect(result).toBeInstanceOf(Promise);
    });

    it('should have loader defined regardless of isDev', () => {
      mockIsDev.mockReturnValue(true);
      const registry = getCitiesAppRegistry();
      expect(registry.loader).toBeDefined();
    });

    it('should have correct app metadata', () => {
      mockIsDev.mockReturnValue(true);
      const registry = getCitiesAppRegistry();
      expect(registry.appName).toBe('Cities');
      expect(registry.id).toBe('cities');
    });
  });

  describe('in production environment (isDev = false)', () => {
    it('should NOT include menuBarLoader when isDev returns false', () => {
      mockIsDev.mockReturnValue(false);
      const registry = getCitiesAppRegistry();
      expect(registry.menuBarLoader).toBeUndefined();
    });

    it('should still have loader defined in production', () => {
      mockIsDev.mockReturnValue(false);
      const registry = getCitiesAppRegistry();
      expect(registry.loader).toBeDefined();
    });

    it('should have correct app metadata in production', () => {
      mockIsDev.mockReturnValue(false);
      const registry = getCitiesAppRegistry();
      expect(registry.isLazy).toBe(true);
    });
  });

  describe('registerCitiesApp helper', () => {
    it('should merge registry with cities entry', () => {
      mockIsDev.mockReturnValue(true);
      const baseRegistry = { existing: { id: 'existing' } } as Record<string, AppRegistryEntry>;
      const result = registerCitiesApp(baseRegistry);

      expect(result).toHaveProperty('existing');
      expect(result).toHaveProperty('cities');
      expect(result.cities).toHaveProperty('loader');
    });

    it('should not mutate the original registry', () => {
      mockIsDev.mockReturnValue(true);
      const baseRegistry = { existing: { id: 'existing' } } as Record<string, AppRegistryEntry>;
      const originalKeys = Object.keys(baseRegistry);
      registerCitiesApp(baseRegistry);
      expect(Object.keys(baseRegistry)).toEqual(originalKeys);
    });
  });
});
