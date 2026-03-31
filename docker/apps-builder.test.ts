import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { detectFramework, generateViteConfig, validateAppId } from './apps-builder';

const TEST_DIR = join(import.meta.dir, '__test_apps__');

function setupAppDir(name: string, pkg?: Record<string, unknown>): string {
  const appDir = join(TEST_DIR, name);
  mkdirSync(appDir, { recursive: true });
  if (pkg) {
    writeFileSync(join(appDir, 'package.json'), JSON.stringify(pkg));
  }
  return appDir;
}

describe('apps-builder', () => {
  beforeEach(() => {
    mkdirSync(TEST_DIR, { recursive: true });
  });

  afterEach(() => {
    if (existsSync(TEST_DIR)) {
      rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  describe('detectFramework', () => {
    it('always returns react', () => {
      const appDir = setupAppDir('any-app', { dependencies: { react: '^18.0.0' } });
      expect(detectFramework(appDir)).toBe('react');
    });

    it('returns react even with no package.json', () => {
      const appDir = setupAppDir('no-pkg');
      expect(detectFramework(appDir)).toBe('react');
    });
  });

  describe('generateViteConfig', () => {
    it('imports @vitejs/plugin-react', () => {
      const config = generateViteConfig('my-app', '/dist/my-app');
      expect(config).toContain("import react from '@vitejs/plugin-react'");
      expect(config).toContain('react()');
    });

    it('includes cssInjectedByJsPlugin', () => {
      const config = generateViteConfig('my-app', '/dist/my-app');
      expect(config).toContain('cssInjectedByJsPlugin');
    });

    it('sets correct outDir', () => {
      const config = generateViteConfig('test-app', '/custom/output');
      expect(config).toContain("outDir: '/custom/output'");
    });

    it('sets __APP_ID__ define with appId', () => {
      const config = generateViteConfig('my-app', '/dist/my-app');
      expect(config).toContain("'my-app'");
    });
  });

  describe('validateAppId', () => {
    it('accepts valid app IDs', () => {
      const appDir = join(TEST_DIR, 'valid-app');
      mkdirSync(appDir, { recursive: true });

      expect(validateAppId('my-app', appDir)).toEqual({ valid: true });
      expect(validateAppId('calculator', appDir)).toEqual({ valid: true });
      expect(validateAppId('game-2048', appDir)).toEqual({ valid: true });
      expect(validateAppId('a', appDir)).toEqual({ valid: true });
    });

    it('rejects empty app ID', () => {
      const appDir = join(TEST_DIR, 'empty-app');
      mkdirSync(appDir, { recursive: true });

      const result = validateAppId('', appDir);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('empty');
    });

    it('rejects app IDs with invalid characters', () => {
      const appDir = join(TEST_DIR, 'invalid-app');
      mkdirSync(appDir, { recursive: true });

      expect(validateAppId('MyApp', appDir).valid).toBe(false);
      expect(validateAppId('my_app', appDir).valid).toBe(false);
      expect(validateAppId('my.app', appDir).valid).toBe(false);
      expect(validateAppId('my app', appDir).valid).toBe(false);
    });

    it('rejects app IDs starting or ending with hyphen', () => {
      const appDir = join(TEST_DIR, 'hyphen-app');
      mkdirSync(appDir, { recursive: true });

      expect(validateAppId('-my-app', appDir).valid).toBe(false);
      expect(validateAppId('my-app-', appDir).valid).toBe(false);
    });

    it('rejects app IDs longer than 64 characters', () => {
      const appDir = join(TEST_DIR, 'long-app');
      mkdirSync(appDir, { recursive: true });

      const longId = 'a'.repeat(65);
      const result = validateAppId(longId, appDir);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('too long');
    });

    it('warns if main.ts does not use __APP_ID__', () => {
      const appDir = join(TEST_DIR, 'no-appid-app');
      mkdirSync(appDir, { recursive: true });
      mkdirSync(join(appDir, 'src'), { recursive: true });
      writeFileSync(
        join(appDir, 'src', 'main.ts'),
        `
export function appReady() {}
export function mount() {}
`,
      );

      const result = validateAppId('test-app', appDir);
      expect(result.valid).toBe(true);
    });

    it('passes when main.ts uses __APP_ID__', () => {
      const appDir = join(TEST_DIR, 'appid-app');
      mkdirSync(appDir, { recursive: true });
      mkdirSync(join(appDir, 'src'), { recursive: true });
      writeFileSync(
        join(appDir, 'src', 'main.ts'),
        `
const APP_ID = __APP_ID__;
export function appReady() {}
`,
      );

      const result = validateAppId('test-app', appDir);
      expect(result.valid).toBe(true);
    });
  });
});
