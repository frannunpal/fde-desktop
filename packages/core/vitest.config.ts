import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.tsx', 'src/**/*.test.ts'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['../../src/Shared/Testing/__mocks__/jsdom-setup.tsx'],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, '../../src'),
      '@domain': resolve(__dirname, '../../src/Domain'),
      '@application': resolve(__dirname, '../../src/Application'),
      '@infrastructure': resolve(__dirname, '../../src/Infrastructure'),
      '@presentation': resolve(__dirname, '../../src/Presentation'),
      '@shared': resolve(__dirname, '../../src/Shared'),
    },
  },
});
