// This file has been automatically migrated to valid ESM format by Storybook.
import type { StorybookConfig } from '@storybook/react-vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const config: StorybookConfig = {
  stories: [
    '../src/**/*.stories.@(ts|tsx)',
    '../packages/core/**/*.stories.@(ts|tsx)',
    '../packages/chat/**/*.stories.@(ts|tsx)',
  ],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async config => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': resolve(__dirname, '../src'),
      '@domain': resolve(__dirname, '../src/Domain'),
      '@application': resolve(__dirname, '../src/Application'),
      '@infrastructure': resolve(__dirname, '../src/Infrastructure'),
      '@presentation': resolve(__dirname, '../src/Presentation'),
      '@shared': resolve(__dirname, '../src/Shared'),
      '@fde-desktop/fde-core': resolve(__dirname, '../packages/core/src/index.ts'),
      '@fde-desktop/fde-core-test': resolve(__dirname, '../packages/core/src/test'),
    };
    // When building for GitHub Pages, storybook lives at /fde-desktop/storybook/
    if (process.env.NODE_ENV === 'production') {
      config.base = '/storybook/';
    }
    return config;
  },
};

export default config;
