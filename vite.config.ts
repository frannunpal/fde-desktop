import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync, mkdirSync } from 'fs';
import { createHash } from 'crypto';

const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8')) as {
  version: string;
};

function manifestShaPlugin() {
  return {
    name: 'manifest-sha',
    writeBundle() {
      const manifestPath = resolve(__dirname, 'dist', 'fs-manifest.json');
      if (!existsSync(manifestPath)) return;

      const manifestContent = readFileSync(manifestPath, 'utf-8');
      const manifest = JSON.parse(manifestContent);

      const contentToHash = JSON.stringify({
        folders: manifest.folders,
        files: manifest.files.map(
          (f: { name: string; folder: string; mimeType: string; url: string }) => ({
            name: f.name,
            folder: f.folder,
          }),
        ),
      });
      const sha = createHash('sha256').update(contentToHash).digest('hex').slice(0, 8);

      manifest.sha = sha;
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    },
  };
}

function copyDocsPlugin() {
  return {
    name: 'copy-docs',
    writeBundle() {
      const docsDir = resolve(__dirname, 'docs');
      const destDir = resolve(__dirname, 'dist', 'Documents');

      if (!existsSync(destDir)) {
        mkdirSync(destDir, { recursive: true });
      }

      const mdFiles = readdirSync(docsDir).filter(f => f.endsWith('.md'));

      for (const file of mdFiles) {
        const src = resolve(docsDir, file);
        const dest = resolve(destDir, file);
        copyFileSync(src, dest);
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react(), manifestShaPlugin(), copyDocsPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          mantine: ['@mantine/core', '@mantine/hooks', '@mantine/dates'],
          motion: ['framer-motion'],
          'icons-vsc': ['react-icons/vsc'],
          'icons-fc': ['react-icons/fc'],
          'icons-bi': ['react-icons/bi'],
          'icons-lu': ['react-icons/lu'],
          tiptap: ['@tiptap/react', '@tiptap/starter-kit', '@tiptap/markdown'],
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
    },
  },
});
