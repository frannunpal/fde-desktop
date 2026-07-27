import { describe, it, expect } from 'vitest';
import { APPS, CORE_APPS, CORE_APP_IDS } from '../../src/constants/apps';

describe('APPS constant', () => {
  it('should contain all core apps', () => {
    const ids = APPS.map(a => a.id);
    expect(ids).toContain('notepad');
    expect(ids).toContain('files');
    expect(ids).toContain('settings');
    expect(ids).toContain('calendar');
    expect(ids).toContain('pdf');
    expect(ids).toContain('image-viewer');
    expect(ids).toContain('uploader');
    expect(ids).toContain('device-info');
    expect(ids).toContain('menuedit');
    expect(ids).toContain('calculator');
  });

  it('should NOT contain extra apps (consumer-specific)', () => {
    const ids = APPS.map(a => a.id);
    expect(ids).not.toContain('terminal');
    expect(ids).not.toContain('code-server');
    expect(ids).not.toContain('storybook');
    expect(ids).not.toContain('welcome');
    expect(ids).not.toContain('linkedin');
    expect(ids).not.toContain('github');
    expect(ids).not.toContain('doom');
    expect(ids).not.toContain('dos-emulator');
  });

  it('should have unique ids', () => {
    const ids = APPS.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every app should have a non-empty name and icon', () => {
    for (const app of APPS) {
      expect(app.name.length).toBeGreaterThan(0);
      expect(app.icon.length).toBeGreaterThan(0);
    }
  });

  it('every app should have positive default dimensions when specified', () => {
    for (const app of APPS) {
      if (app.defaultWidth !== undefined) expect(app.defaultWidth).toBeGreaterThan(0);
      if (app.defaultHeight !== undefined) expect(app.defaultHeight).toBeGreaterThan(0);
      if (app.minWidth !== undefined && app.minWidth !== false)
        expect(app.minWidth).toBeGreaterThan(0);
      if (app.minHeight !== undefined && app.minHeight !== false)
        expect(app.minHeight).toBeGreaterThan(0);
    }
  });

  it('min dimensions should not exceed default dimensions', () => {
    for (const app of APPS) {
      if (app.defaultWidth !== undefined && app.minWidth !== undefined && app.minWidth !== false) {
        expect(app.minWidth).toBeLessThanOrEqual(app.defaultWidth);
      }
      if (
        app.defaultHeight !== undefined &&
        app.minHeight !== undefined &&
        app.minHeight !== false
      ) {
        expect(app.minHeight).toBeLessThanOrEqual(app.defaultHeight);
      }
    }
  });
});

describe('CORE_APPS', () => {
  it('should contain core apps for NPM package', () => {
    const ids = CORE_APPS.map(a => a.id);
    expect(ids).toContain('files');
    expect(ids).toContain('settings');
    expect(ids).toContain('notepad');
    expect(ids).toContain('image-viewer');
    expect(ids).toContain('pdf');
    expect(ids).toContain('uploader');
    expect(ids).toContain('device-info');
    expect(ids).toContain('calendar');
    expect(ids).toContain('menuedit');
  });

  it('should have exactly 11 core apps', () => {
    expect(CORE_APPS).toHaveLength(11);
  });

  it('CORE_APP_IDS should match CORE_APPS ids', () => {
    const coreAppIds = CORE_APPS.map(a => a.id);
    expect(CORE_APP_IDS).toEqual(coreAppIds);
  });
});

describe('APPS equals CORE_APPS', () => {
  it('APPS should equal CORE_APPS since there are no built-in extra apps', () => {
    expect(APPS.map(a => a.id).sort()).toEqual(CORE_APPS.map(a => a.id).sort());
  });

  it('APPS should have exactly 11 apps by default', () => {
    expect(APPS).toHaveLength(11);
  });
});
