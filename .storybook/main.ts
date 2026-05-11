// This file has been automatically migrated to valid ESM format by Storybook.
import type { StorybookConfig } from '@storybook/react-vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');

/**
 * Centralized path alias configuration - DRY principle
 */
const PATH_ALIASES = {
  '@': 'src',
  '@domain': 'src/Domain',
  '@application': 'src/Application',
  '@infrastructure': 'src/Infrastructure',
  '@presentation': 'src/Presentation',
  '@shared': 'src/Shared',
  '@fde-desktop/fde-core': 'packages/core/src/index.ts',
  '@fde-desktop/fde-core-test': 'packages/core/src/test',
} as const;

// Generate Vite resolve.alias entries
const viteAliases = Object.fromEntries(
  Object.entries(PATH_ALIASES).map(([key, value]) => [key, resolve(rootDir, value)]),
);

const config: StorybookConfig = {
  stories: [
    '../src/**/*.stories.@(ts|tsx)',
    '../packages/core/**/*.stories.@(ts|tsx)',
    '../packages/chat/**/*.stories.@(ts|tsx)',
  ],
  addons: [],
  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },
  viteFinal: async config => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      ...viteAliases,
    } as Record<string, string>;

    // Configure Rolldown options for TypeScript resolution (Vite 8+ uses Rolldown)
    // Point to the tsconfig that covers all source files
    config.optimizeDeps = config.optimizeDeps ?? {};
    config.optimizeDeps.rolldownOptions = config.optimizeDeps.rolldownOptions ?? {};
    config.optimizeDeps.rolldownOptions.tsconfig = resolve(rootDir, 'tsconfig.app.json');

    // When building for GitHub Pages, storybook lives at /fde-desktop/storybook/
    if (process.env.NODE_ENV === 'production') {
      config.base = '/storybook/';
    }
    return config;
  },
};

export default config;

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}
