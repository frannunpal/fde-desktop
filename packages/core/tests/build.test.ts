import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'fs';
import { resolve } from 'path';

const distPath = resolve(__dirname, '../dist');

describe('Package Build', () => {
  it('should build successfully', () => {
    expect(existsSync(distPath)).toBe(true);
    expect(existsSync(resolve(distPath, 'index.js'))).toBe(true);
    expect(existsSync(resolve(distPath, 'index.d.ts'))).toBe(true);
  });

  it('should generate declaration files for all modules', () => {
    const expectedModules = [
      'apps',
      'constants',
      'domain',
      'hooks',
      'i18n',
      'infrastructure',
      'interfaces',
      'stores',
      'types',
      'utils',
    ];

    for (const mod of expectedModules) {
      const modPath = resolve(distPath, mod);
      expect(existsSync(modPath)).toBe(true);
      expect(existsSync(resolve(modPath, 'index.d.ts'))).toBe(true);
    }
  });

  it('should generate source maps', () => {
    expect(existsSync(resolve(distPath, 'index.js.map'))).toBe(true);
  });

  it('should generate main entry point with correct size', () => {
    const indexPath = resolve(distPath, 'index.js');
    const stats = statSync(indexPath);
    expect(stats.size).toBeGreaterThan(10000);
    expect(stats.size).toBeLessThan(500000);
  });

  it('should have components directory (even if empty exports)', () => {
    const componentsPath = resolve(distPath, 'components');
    expect(existsSync(componentsPath)).toBe(true);
  });
});
