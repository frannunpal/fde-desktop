import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

export default defineConfig({
  base: '',
  define: {
    '__APP_ID__': JSON.stringify(process.env.VITE_APP_ID || 'test-custom-app-visual'),
  },
  plugins: [
    // @ts-expect-error - Vite version compatibility
    cssInjectedByJsPlugin(),
    react(),
  ],
  build: {
    outDir: '../../dist-apps/test-custom-app-visual',
    emptyOutDir: true,
    rollupOptions: {
      input: 'src/main.tsx',
      output: {
        entryFileNames: 'index.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
