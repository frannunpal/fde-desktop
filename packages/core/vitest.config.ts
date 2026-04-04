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
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'tests/**/*'],
  },
  resolve: {
    alias: {
      '@fde-desktop/fde-core': resolve(__dirname, './src/index.ts'),
    },
  },
});
