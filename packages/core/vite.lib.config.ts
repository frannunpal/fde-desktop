import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    react(),
    dts({
      include: ['src'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
        'src/**/*.stories.ts',
        'src/**/*.stories.tsx',
        'src/infrastructure/Loaders/jsDosLoader.ts',
      ],
      rollupTypes: true,
      tsconfigPath: './tsconfig.json',
    }),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es', 'cjs'],
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rollupOptions: {
      external: (id) => {
        // Bundle Mantine (noExternal), externalize everything else
        if (id.startsWith('@mantine/')) return false;
        if (id === 'react' || id === 'react-dom' || id === 'react/jsx-runtime') return true;
        // Externalize all other node_modules
        return !id.startsWith('.') && !id.startsWith('/') && !id.startsWith('\0');
      },
      output: {
        preserveModules: false,
        assetFileNames: () => 'index.css',
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
        },
      },
    },
    cssCodeSplit: false,
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  css: {
    modules: {
      localsConvention: 'camelCase',
    },
  },
});
