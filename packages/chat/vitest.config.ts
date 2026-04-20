import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
      },
    },
    globals: true,
    setupFiles: ['./test-setup.tsx'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/tests/visual/**'],
  },
});
