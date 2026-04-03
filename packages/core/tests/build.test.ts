import { describe, it, expect } from 'vitest';
import { existsSync, statSync, readFileSync } from 'fs';
import { resolve } from 'path';

const distPath = resolve(__dirname, '../dist');

describe('Package Build', () => {
  it('should build successfully', () => {
    expect(existsSync(distPath)).toBe(true);
    expect(existsSync(resolve(distPath, 'index.js'))).toBe(true);
    expect(existsSync(resolve(distPath, 'index.d.ts'))).toBe(true);
  });

  it('should generate both ESM and CJS bundles', () => {
    expect(existsSync(resolve(distPath, 'index.js'))).toBe(true);
    expect(existsSync(resolve(distPath, 'index.cjs'))).toBe(true);
    expect(existsSync(resolve(distPath, 'index.d.ts'))).toBe(true);
    expect(existsSync(resolve(distPath, 'index.d.cts'))).toBe(true);
  });

  it('should generate main entry point with correct size', () => {
    const indexPath = resolve(distPath, 'index.js');
    const stats = statSync(indexPath);
    expect(stats.size).toBeGreaterThan(10000);
    expect(stats.size).toBeLessThan(1000000);
  });

  it('should have valid ESM imports (no require polyfill)', () => {
    const indexPath = resolve(distPath, 'index.js');
    const content = readFileSync(indexPath, 'utf-8');

    expect(content).not.toContain('rolldown/runtime');
    expect(content).not.toContain('var require_');

    const lines = content.split('\n').slice(0, 20).join('\n');
    expect(lines).toMatch(/^import /);
  });

  it('should export all modules from index', () => {
    const dtsPath = resolve(distPath, 'index.d.ts');
    const content = readFileSync(dtsPath, 'utf-8');

    const expectedExports = ['CORE_APPS', 'useDesktopStore', 'fileSystem', 'FilesApp'];

    for (const exp of expectedExports) {
      expect(content).toContain(exp);
    }
  });
});
