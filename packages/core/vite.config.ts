import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'FdeCore',
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          'react/jsx-runtime': 'jsxRuntime',
        },
      },
    },
    sourcemap: false,
    outDir: 'dist',
    emptyOutDir: true,
  },
  plugins: [
    react(),
    dts({
      include: ['src/**/*'],
      exclude: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
      outDir: 'dist',
      tsconfigPath: './tsconfig.json',
      skipDiagnostics: true,
      noEmitOnError: false,
      afterDiagnostic: async () => {},
      entryRoot: 'src',
      aliasesExclude: [/^@/],
    }),
  ],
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
