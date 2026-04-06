import { describe, it, expect } from 'vitest';
import { APPS, CORE_APPS, EXTRA_APPS, CORE_APP_IDS, EXTRA_APP_IDS } from '../../src/constants/apps';

describe('APPS constant', () => {
  it('should contain all required apps', () => {
    const ids = APPS.map(a => a.id);
    expect(ids).toContain('notepad');
    expect(ids).toContain('terminal');
    expect(ids).toContain('code-server');
    expect(ids).toContain('files');
    expect(ids).toContain('settings');
    expect(ids).toContain('calendar');
    expect(ids).toContain('pdf');
    expect(ids).toContain('storybook');
    expect(ids).toContain('image-viewer');
    expect(ids).toContain('linkedin');
    expect(ids).toContain('github');
    expect(ids).toContain('doom');
    expect(ids).toContain('dos-emulator');
    expect(ids).toContain('uploader');
    expect(ids).toContain('device-info');
    expect(ids).toContain('welcome');
    expect(ids).toContain('menuedit');
    expect(ids).toHaveLength(17);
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

  it('should have exactly 9 core apps', () => {
    expect(CORE_APPS).toHaveLength(9);
  });

  it('CORE_APP_IDS should match CORE_APPS ids', () => {
    const coreAppIds = CORE_APPS.map(a => a.id);
    expect(CORE_APP_IDS).toEqual(coreAppIds);
  });
});

describe('EXTRA_APPS', () => {
  it('should contain repo-specific apps', () => {
    const ids = EXTRA_APPS.map(a => a.id);
    expect(ids).toContain('welcome');
    expect(ids).toContain('storybook');
    expect(ids).toContain('linkedin');
    expect(ids).toContain('github');
    expect(ids).toContain('terminal');
    expect(ids).toContain('code-server');
    expect(ids).toContain('dos-emulator');
    expect(ids).toContain('doom');
  });

  it('should have exactly 8 extra apps', () => {
    expect(EXTRA_APPS).toHaveLength(8);
  });

  it('EXTRA_APP_IDS should match EXTRA_APPS ids', () => {
    const extraAppIds = EXTRA_APPS.map(a => a.id);
    expect(EXTRA_APP_IDS).toEqual(extraAppIds);
  });
});

describe('APPS split', () => {
  it('APPS should be combination of CORE_APPS and EXTRA_APPS', () => {
    const coreIds = CORE_APPS.map(a => a.id);
    const extraIds = EXTRA_APPS.map(a => a.id);
    const allIds = APPS.map(a => a.id);

    expect([...coreIds, ...extraIds].sort()).toEqual(allIds.sort());
  });

  it('CORE_APPS and EXTRA_APPS should have no overlapping ids', () => {
    const coreIds = new Set(CORE_APPS.map(a => a.id));
    const extraIds = EXTRA_APPS.map(a => a.id);

    for (const id of extraIds) {
      expect(coreIds.has(id)).toBe(false);
    }
  });
});
