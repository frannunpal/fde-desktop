import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: {
    include: ['@theatre/studio', '@theatre/core', '@theatre/r3f'],
  },
  build: {
    outDir: 'electron/dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: id => {
          if (id.includes('@mantine/core') || id.includes('@mantine/hooks')) {
            return 'mantine';
          }
          if (id.includes('framer-motion')) {
            return 'motion';
          }
          if (id.includes('react-icons/vsc')) {
            return 'icons-vsc';
          }
          if (id.includes('react-icons/fc')) {
            return 'icons-fc';
          }
          if (id.includes('react-icons/fi')) {
            return 'icons-fi';
          }
          // xterm packages are large (~300KB), separate them from TerminalApp
          if (id.includes('node_modules/@xterm/') || id.includes('node_modules/xterm/')) {
            return 'xterm';
          }
          return null;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@domain': resolve(__dirname, 'src/Domain'),
      '@application': resolve(__dirname, 'src/Application'),
      '@infrastructure': resolve(__dirname, 'src/Infrastructure'),
      '@presentation': resolve(__dirname, 'src/Presentation'),
      '@shared': resolve(__dirname, 'src/Shared'),
      '@fde-desktop/fde-core': resolve(__dirname, 'packages/core/src/index.ts'),
      '@fde-desktop/cities': resolve(__dirname, 'packages/cities/src'),
      '@fde-desktop/cities/Integration/CitiesApp': resolve(
        __dirname,
        'packages/cities/src/Integration/CitiesApp.tsx',
      ),
      '@fde-desktop/cities/Integration/CitiesAppMenuBar': resolve(
        __dirname,
        'packages/cities/src/Integration/CitiesAppMenuBar.tsx',
      ),
    },
  },
});
