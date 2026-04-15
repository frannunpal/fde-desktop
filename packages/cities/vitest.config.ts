import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    setupFiles: ['./src/test/setup.ts'],
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    deps: {
      inline: ['dom-mock'],
    },
    alias: {
      'jsts/dist/jsts.min.js': resolve(__dirname, './src/test/__mocks__/jsts.mock.ts'),
      '@theatre/core': resolve(__dirname, './src/test/__mocks__/theatre-core.mock.ts'),
      '@theatre/r3f/dist/extension': resolve(
        __dirname,
        './src/test/__mocks__/theatre-r3f-dist/extension.ts',
      ),
      '@theatre/r3f': resolve(__dirname, './src/test/__mocks__/theatre-r3f.mock.ts'),
      '@theatre/studio': resolve(__dirname, './src/test/__mocks__/theatre-studio.mock.ts'),
    },
  },
});
