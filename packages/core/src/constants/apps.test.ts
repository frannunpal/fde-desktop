import { describe, it, expect } from 'vitest';
import type { AppEntry } from '../interfaces/IAppEntry';

describe('APPS', () => {
  it('should only contain core apps by default', async () => {
    const { APPS } = await import('./apps');
    const { CORE_APPS } = await import('./coreApps');
    const coreIds = CORE_APPS.map(a => a.id);
    for (const app of APPS) {
      expect(coreIds).toContain(app.id);
    }
  });

  it('should NOT include consumer-specific apps (terminal, doom, etc.)', async () => {
    const { APPS } = await import('./apps');
    const consumerIds = [
      'terminal',
      'code-server',
      'storybook',
      'welcome',
      'linkedin',
      'github',
      'doom',
      'dos-emulator',
    ];
    const appIds = APPS.map(a => a.id);
    for (const id of consumerIds) {
      expect(appIds).not.toContain(id);
    }
  });
});

describe('DESKTOP_APPS_ORDER', () => {
  it('should only contain core app IDs', async () => {
    const { DESKTOP_APPS_ORDER } = await import('./apps');
    const { CORE_APP_IDS } = await import('./coreApps');
    for (const id of DESKTOP_APPS_ORDER) {
      expect(CORE_APP_IDS).toContain(id);
    }
  });

  it('should NOT contain consumer-specific app IDs', async () => {
    const { DESKTOP_APPS_ORDER } = await import('./apps');
    const consumerIds = [
      'terminal',
      'code-server',
      'storybook',
      'welcome',
      'linkedin',
      'github',
      'doom',
      'dos-emulator',
    ];
    for (const id of consumerIds) {
      expect(DESKTOP_APPS_ORDER).not.toContain(id);
    }
  });
});

describe('registerCustomApps', () => {
  it('should add a new app entry to APPS', async () => {
    const { registerCustomApps, APPS } = await import('./apps');
    const sizeBefore = APPS.length;

    const newApp: AppEntry = { id: 'test-app-register', name: 'Test App', icon: '🧪' };
    registerCustomApps([newApp]);

    expect(APPS.length).toBe(sizeBefore + 1);
    expect(APPS.find(a => a.id === 'test-app-register')).toEqual(newApp);
  });

  it('should not add duplicates if called twice with the same app', async () => {
    const { registerCustomApps, APPS } = await import('./apps');
    const newApp: AppEntry = { id: 'test-app-dedup', name: 'Dedup App', icon: '🔁' };

    registerCustomApps([newApp]);
    const sizeAfterFirst = APPS.length;
    registerCustomApps([newApp]);

    expect(APPS.length).toBe(sizeAfterFirst);
  });

  it('should register multiple apps at once', async () => {
    const { registerCustomApps, APPS } = await import('./apps');
    const sizeBefore = APPS.length;

    registerCustomApps([
      { id: 'test-multi-1', name: 'Multi 1', icon: '1️⃣' },
      { id: 'test-multi-2', name: 'Multi 2', icon: '2️⃣' },
    ]);

    expect(APPS.length).toBe(sizeBefore + 2);
    expect(APPS.find(a => a.id === 'test-multi-1')).toBeDefined();
    expect(APPS.find(a => a.id === 'test-multi-2')).toBeDefined();
  });
});

describe('registerDesktopApps', () => {
  it('should add new IDs to DESKTOP_APPS_ORDER', async () => {
    const { registerDesktopApps, DESKTOP_APPS_ORDER } = await import('./apps');
    registerDesktopApps(['welcome', 'terminal']);
    expect(DESKTOP_APPS_ORDER).toContain('welcome');
    expect(DESKTOP_APPS_ORDER).toContain('terminal');
  });

  it('should not add duplicate IDs', async () => {
    const { registerDesktopApps, DESKTOP_APPS_ORDER } = await import('./apps');
    registerDesktopApps(['welcome']);
    const sizeAfterFirst = DESKTOP_APPS_ORDER.length;
    registerDesktopApps(['welcome']);
    expect(DESKTOP_APPS_ORDER.length).toBe(sizeAfterFirst);
  });

  it('should append IDs in the order provided', async () => {
    const { registerDesktopApps, DESKTOP_APPS_ORDER } = await import('./apps');
    const sizeBefore = DESKTOP_APPS_ORDER.length;
    registerDesktopApps(['doom', 'linkedin']);
    expect(DESKTOP_APPS_ORDER[sizeBefore]).toBe('doom');
    expect(DESKTOP_APPS_ORDER[sizeBefore + 1]).toBe('linkedin');
  });
});
