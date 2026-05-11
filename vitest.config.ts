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
    setupFiles: ['src/Shared/Testing/__mocks__/jsdom-setup.tsx'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/tests/**',
      'docker/**',
      'packages/core/src/server/**',
      'packages/cities/tests/**',
      '**/*.visual.spec.ts',
      '**/*.e2e.spec.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/Domain/**'],
      exclude: ['src/**/*.d.ts', 'src/**/index.ts'],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@domain': resolve(__dirname, 'src/Domain'),
      '@infrastructure': resolve(__dirname, 'src/Infrastructure'),
      '@presentation': resolve(__dirname, 'src/Presentation'),
      '@shared': resolve(__dirname, 'src/Shared'),
      '@fde-desktop/fde-core': resolve(__dirname, 'packages/core/src/index.ts'),
      '@core': resolve(__dirname, 'packages/core/src'),
    },
  },
});
