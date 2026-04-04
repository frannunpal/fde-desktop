import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: false,
  splitting: false,
  sourcemap: false,
  clean: true,
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  noExternal: ['@mantine/core', '@mantine/hooks', '@mantine/dates'],
  minify: false,
  treeshake: true,
  esbuildOptions(options) {
    options.loader = {
      ...options.loader,
      '.css': 'css',
    };
  },
});
