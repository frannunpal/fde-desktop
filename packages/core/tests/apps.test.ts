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

describe('APPS constant', () => {
  it('should equal CORE_APPS by default (no built-in extra apps)', async () => {
    const { CORE_APPS, APPS } = await import('../src/index');
    expect(APPS.length).toBe(CORE_APPS.length);
  });

  it('should not contain consumer-specific app IDs by default', async () => {
    const { APPS } = await import('../src/index');
    const ids = APPS.map(a => a.id);
    expect(ids).not.toContain('terminal');
    expect(ids).not.toContain('code-server');
    expect(ids).not.toContain('storybook');
    expect(ids).not.toContain('welcome');
    expect(ids).not.toContain('doom');
  });
});
