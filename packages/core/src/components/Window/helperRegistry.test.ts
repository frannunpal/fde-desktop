// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';

/**
 * Tests for the helperRegistry — verifies that all core apps are
 * properly registered so they can be opened from the Launcher.
 */
describe('helperRegistry — CORE_REGISTRY', () => {
  it('should register calculator app', async () => {
    const { CORE_REGISTRY, initCoreRegistry } = await import('./helperRegistry');
    initCoreRegistry();
    expect(CORE_REGISTRY.calculator).toBeDefined();
    expect(CORE_REGISTRY.calculator.appName).toBe('Calculator');
  });

  it('should register all core apps', async () => {
    const { CORE_REGISTRY, initCoreRegistry } = await import('./helperRegistry');
    initCoreRegistry();
    const coreIds = [
      'files',
      'settings',
      'notepad',
      'image-viewer',
      'pdf',
      'uploader',
      'menuedit',
      'device-info',
      'calendar',
      'calculator',
      'wiki',
    ];
    for (const id of coreIds) {
      expect(CORE_REGISTRY[id]).toBeDefined();
    }
  });

  it('should have lazy loader for calculator', async () => {
    const { CORE_REGISTRY, initCoreRegistry } = await import('./helperRegistry');
    initCoreRegistry();
    expect(CORE_REGISTRY.calculator.isLazy).toBe(true);
  });

  it('should resolve calculator lazy component', async () => {
    const { CalculatorAppLazy } = await import('./lazyApps');
    // Lazy components are objects with a $$typeof symbol
    expect(CalculatorAppLazy).toBeDefined();
    expect(CalculatorAppLazy.$$typeof).toBeDefined();
  });

  it('should have calculator in coreApps constants', async () => {
    const { CORE_APPS, CORE_APP_IDS } = await import('../../constants/coreApps');
    expect(CORE_APP_IDS).toContain('calculator');
    expect(CORE_APPS.find(a => a.id === 'calculator')).toBeDefined();
  });

  it('should have calculator in APPS array', async () => {
    const { APPS } = await import('../../constants/apps');
    expect(APPS.find(a => a.id === 'calculator')).toBeDefined();
  });
});
