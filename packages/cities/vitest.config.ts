import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    {
      name: 'mock-css',
      enforce: 'pre',
      resolveId(id) {
        if (id.endsWith('.css')) return id;
      },
      load(id) {
        if (id.endsWith('.css')) return '';
      },
    },
  ],
  test: {
    setupFiles: ['./src/test/setup.tsx'],
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    deps: {
      inline: ['dom-mock'],
    },
    alias: {
      '@': resolve(__dirname, './src'),
      '@fde-desktop/fde-core': resolve(__dirname, '../core/src/index.ts'),
      'jsts/dist/jsts.min.js': resolve(__dirname, './src/test/__mocks__/jsts.mock.ts'),
    },
  },
  ssr: {
    noExternal: [/@mantine\/.*/],
  },
});
