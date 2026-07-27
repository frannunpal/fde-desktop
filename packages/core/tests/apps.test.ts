import { describe, it, expect, beforeAll } from 'vitest';
import type { AppEntry } from '../src/constants/apps';

let CORE_APPS: AppEntry[];
let CORE_APP_IDS: string[];
let APPS: AppEntry[];

beforeAll(async () => {
  const mod = await import('../src/index');
  CORE_APPS = mod.CORE_APPS as AppEntry[];
  CORE_APP_IDS = mod.CORE_APP_IDS as string[];
  APPS = mod.APPS as AppEntry[];
}, 30000);

describe('Core Apps', () => {
  it('should have 11 core apps', () => {
    expect(CORE_APPS).toHaveLength(11);
  });

  it('should have correct core app IDs', () => {
    const expectedIds = [
      'calculator',
      'calendar',
      'device-info',
      'files',
      'image-viewer',
      'menuedit',
      'notepad',
      'pdf',
      'settings',
      'uploader',
      'wiki',
    ];

    expect(CORE_APP_IDS.sort()).toEqual(expectedIds.sort());
  });

  it('should have all required properties for each app', () => {
    for (const app of CORE_APPS) {
      expect(app.id).toBeDefined();
      expect(app.name).toBeDefined();
      expect(app.icon).toBeDefined();
      expect(typeof app.id).toBe('string');
      expect(typeof app.name).toBe('string');
      expect(typeof app.icon).toBe('string');
    }
  });

  it('should have unique IDs', () => {
    const ids = CORE_APPS.map(app => app.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });
});

describe('APPS constant', () => {
  it('should equal CORE_APPS by default (no built-in extra apps)', () => {
    expect(APPS.length).toBe(CORE_APPS.length);
  });

  it('should not contain consumer-specific app IDs by default', () => {
    const ids = APPS.map(a => a.id);
    expect(ids).not.toContain('terminal');
    expect(ids).not.toContain('code-server');
    expect(ids).not.toContain('storybook');
    expect(ids).not.toContain('welcome');
    expect(ids).not.toContain('doom');
  });
});
