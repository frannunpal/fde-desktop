import { defineConfig } from 'tsup';
import cssModulesPlugin from 'esbuild-css-modules-plugin';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: true,
  sourcemap: false,
  clean: true,
  external: ['react', 'react-dom', 'react/jsx-runtime', 'vitest'],
  noExternal: ['@mantine/core', '@mantine/hooks', '@mantine/dates'],
  minify: false,
  treeshake: true,
  esbuildPlugins: [cssModulesPlugin({ force: true })],
});
