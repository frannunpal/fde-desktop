import { describe, it, expect } from 'vitest';
import { existsSync, statSync, readFileSync } from 'fs';
import { resolve } from 'path';

const pkgPath = resolve(__dirname, '../package.json');
const distPath = resolve(__dirname, '../dist');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));

describe('package.json exports integrity', () => {
  it('should declare CSS export', () => {
    expect(pkg.exports['./dist/index.css']).toBe('./dist/index.css');
  });

  it('every export path should point to an existing file in dist/', () => {
    const walk = (obj: unknown): string[] => {
      if (typeof obj === 'string') return [obj];
      if (typeof obj === 'object' && obj !== null)
        return Object.values(obj as Record<string, unknown>).flatMap(walk);
      return [];
    };

    const paths: string[] = walk(pkg.exports);
    for (const p of paths) {
      const abs = resolve(__dirname, '..', p);
      expect(existsSync(abs), `Missing export target: ${p}`).toBe(true);
    }
  });

  it('dist/index.css should exist and have substantial content', () => {
    const cssPath = resolve(distPath, 'index.css');
    expect(existsSync(cssPath)).toBe(true);
    expect(statSync(cssPath).size).toBeGreaterThan(1000);
  });

  it('dist/index.css should contain bundled Mantine styles', () => {
    const css = readFileSync(resolve(distPath, 'index.css'), 'utf-8');
    expect(css).toContain('--mantine');
  });
});
