import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
      },
    },
    globals: true,
    isolate: true,
    setupFiles: ['./src/test/setup.tsx'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/*.skip.*',
      'src/server/**',
      'tests/build.test.ts',
      'tests/package-exports.test.ts',
    ],
  },
  resolve: {
    alias: {
      '@fde-desktop/fde-core': resolve(__dirname, './src/index.ts'),
    },
  },
});
