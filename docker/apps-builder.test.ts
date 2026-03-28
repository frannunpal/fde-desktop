import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { detectFramework, generateViteConfig } from './apps-builder';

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
    it('returns vanilla when no package.json exists', () => {
      const appDir = setupAppDir('no-pkg');
      expect(detectFramework(appDir)).toBe('vanilla');
    });

    it('returns vanilla when no known framework deps', () => {
      const appDir = setupAppDir('vanilla-app', {
        dependencies: { lodash: '^4.0.0' },
      });
      expect(detectFramework(appDir)).toBe('vanilla');
    });

    it('detects vue', () => {
      const appDir = setupAppDir('vue-app', {
        dependencies: { vue: '^3.0.0' },
      });
      expect(detectFramework(appDir)).toBe('vue');
    });

    it('detects react via react dep', () => {
      const appDir = setupAppDir('react-app', {
        dependencies: { react: '^18.0.0', 'react-dom': '^18.0.0' },
      });
      expect(detectFramework(appDir)).toBe('react');
    });

    it('detects react via react-dom only', () => {
      const appDir = setupAppDir('react-dom-app', {
        dependencies: { 'react-dom': '^18.0.0' },
      });
      expect(detectFramework(appDir)).toBe('react');
    });

    it('detects preact (takes priority over react check)', () => {
      const appDir = setupAppDir('preact-app', {
        dependencies: { preact: '^10.0.0' },
      });
      expect(detectFramework(appDir)).toBe('preact');
    });

    it('detects svelte', () => {
      const appDir = setupAppDir('svelte-app', {
        devDependencies: { svelte: '^4.0.0' },
      });
      expect(detectFramework(appDir)).toBe('svelte');
    });

    it('picks up deps from devDependencies', () => {
      const appDir = setupAppDir('dev-deps-app', {
        devDependencies: { vue: '^3.0.0' },
      });
      expect(detectFramework(appDir)).toBe('vue');
    });

    it('returns vanilla for invalid package.json', () => {
      const appDir = setupAppDir('invalid-pkg');
      writeFileSync(join(appDir, 'package.json'), 'not-json{{{');
      expect(detectFramework(appDir)).toBe('vanilla');
    });
  });

  describe('generateViteConfig', () => {
    it('vanilla config has no framework plugin', () => {
      const config = generateViteConfig('my-app', '/dist/my-app', 'vanilla');
      expect(config).not.toContain('@vitejs/plugin-vue');
      expect(config).not.toContain('@vitejs/plugin-react');
      expect(config).not.toContain('@preact/preset-vite');
      expect(config).not.toContain('@sveltejs/vite-plugin-svelte');
      expect(config).toContain('cssInjectedByJsPlugin');
    });

    it('vue config imports @vitejs/plugin-vue', () => {
      const config = generateViteConfig('vue-app', '/dist/vue-app', 'vue');
      expect(config).toContain("import vue from '@vitejs/plugin-vue'");
      expect(config).toContain('vue()');
    });

    it('react config imports @vitejs/plugin-react', () => {
      const config = generateViteConfig('react-app', '/dist/react-app', 'react');
      expect(config).toContain("import react from '@vitejs/plugin-react'");
      expect(config).toContain('react()');
    });

    it('preact config imports @preact/preset-vite', () => {
      const config = generateViteConfig('preact-app', '/dist/preact-app', 'preact');
      expect(config).toContain("import preact from '@preact/preset-vite'");
      expect(config).toContain('preact()');
    });

    it('svelte config imports @sveltejs/vite-plugin-svelte', () => {
      const config = generateViteConfig('svelte-app', '/dist/svelte-app', 'svelte');
      expect(config).toContain("from '@sveltejs/vite-plugin-svelte'");
      expect(config).toContain('svelte()');
    });

    it('sets correct outDir in all configs', () => {
      const config = generateViteConfig('test-app', '/custom/output', 'react');
      expect(config).toContain("outDir: '/custom/output'");
    });

    it('defaults to vanilla when framework not specified', () => {
      const config = generateViteConfig('app', '/dist');
      expect(config).not.toContain("import vue");
      expect(config).not.toContain("import react");
    });
  });
});
