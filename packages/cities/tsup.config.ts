import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/Integration/CitiesApp.tsx', 'src/Integration/CitiesAppMenuBar.tsx'],
  format: ['esm'],
  dts: true,
  // Mark geometry libraries as external - they'll be provided by the consumer
  external: ['jsts', 'polyk'],
  splitting: true,
  treeshake: true,
});
