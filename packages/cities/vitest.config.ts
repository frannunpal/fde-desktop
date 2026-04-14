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
    },
  },
});
