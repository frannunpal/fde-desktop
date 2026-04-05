import { describe, it, expect } from 'vitest';

describe('Core Apps', () => {
  it('should have 9 core apps', async () => {
    const { CORE_APPS } = await import('../src/index');
    expect(CORE_APPS).toHaveLength(9);
  });

  it('should have correct core app IDs', async () => {
    const { CORE_APP_IDS } = await import('../src/index');

    const expectedIds = [
      'files',
      'settings',
      'notepad',
      'image-viewer',
      'pdf',
      'uploader',
      'menuedit',
      'device-info',
      'calendar',
    ];

    expect(CORE_APP_IDS.sort()).toEqual(expectedIds.sort());
  });

  it('should have all required properties for each app', async () => {
    const { CORE_APPS } = await import('../src/index');

    for (const app of CORE_APPS) {
      expect(app.id).toBeDefined();
      expect(app.name).toBeDefined();
      expect(app.icon).toBeDefined();
      expect(typeof app.id).toBe('string');
      expect(typeof app.name).toBe('string');
      expect(typeof app.icon).toBe('string');
    }
  });

  it('should have unique IDs', async () => {
    const { CORE_APPS } = await import('../src/index');
    const ids = CORE_APPS.map(app => app.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });
});

describe('Extra Apps', () => {
  it('should have 8 extra apps', async () => {
    const { EXTRA_APPS } = await import('../src/index');
    expect(EXTRA_APPS).toHaveLength(8);
  });

  it('should have correct extra app IDs', async () => {
    const { EXTRA_APP_IDS } = await import('../src/index');

    const expectedIds = [
      'welcome',
      'storybook',
      'linkedin',
      'github',
      'terminal',
      'code-server',
      'dos-emulator',
      'doom',
    ];

    expect(EXTRA_APP_IDS.sort()).toEqual(expectedIds.sort());
  });

  it('should have all required properties for each app', async () => {
    const { EXTRA_APPS } = await import('../src/index');

    for (const app of EXTRA_APPS) {
      expect(app.id).toBeDefined();
      expect(app.name).toBeDefined();
      expect(app.icon).toBeDefined();
    }
  });
});

describe('Apps Split', () => {
  it('CORE_APPS and EXTRA_APPS should not overlap', async () => {
    const { CORE_APP_IDS, EXTRA_APP_IDS } = await import('../src/index');

    const coreSet = new Set(CORE_APP_IDS);
    const extraSet = new Set(EXTRA_APP_IDS);

    for (const id of coreSet) {
      expect(extraSet.has(id)).toBe(false);
    }

    for (const id of extraSet) {
      expect(coreSet.has(id)).toBe(false);
    }
  });

  it('combined apps count should equal total', async () => {
    const { CORE_APPS, EXTRA_APPS, APPS } = await import('../src/index');

    expect(CORE_APPS.length + EXTRA_APPS.length).toBe(APPS.length);
  });
});
