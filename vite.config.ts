import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'fs';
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

function copyDistAssetsPlugin() {
  return {
    name: 'copy-dist-assets',
    writeBundle() {
      const distRoot = resolve(__dirname, 'dist');
      const assets = [
        [resolve(__dirname, 'README.md'), resolve(distRoot, 'README.md')],
        [resolve(__dirname, 'wallpaper-open.png'), resolve(distRoot, 'wallpaper-open.png')],
        [resolve(__dirname, 'docker-compose.ghcr.yml'), resolve(distRoot, 'docker-compose.yml')],
      ] as const;

      for (const [src, dest] of assets) {
        if (existsSync(src)) copyFileSync(src, dest);
      }
    },
  };
}

function wikiPrettyUrlsPlugin() {
  return {
    name: 'wiki-pretty-urls',
    configureServer(server: import('vite').ViteDevServer) {
      server.middlewares.use(
        (
          req: import('http').IncomingMessage,
          _res: import('http').ServerResponse,
          next: () => void,
        ) => {
          // Handle wiki requests
          if (req.url?.startsWith('/wiki')) {
            // /wiki/ → /wiki/index.html
            if (req.url === '/wiki' || req.url === '/wiki/') {
              req.url = '/wiki/index.html';
            }
            // /wiki/path/ (trailing slash) → /wiki/path/index.html
            else if (req.url.endsWith('/') && !req.url.includes('.')) {
              req.url = req.url.slice(0, -1) + '/index.html';
            }
            // /wiki/path/to/page → /wiki/path/to/page.html
            else if (!req.url.includes('.')) {
              req.url = req.url + '.html';
            }
          }
          next();
        },
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react(), manifestShaPlugin(), copyDistAssetsPlugin(), wikiPrettyUrlsPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  // Serve dist-apps as static files in development
  publicDir: 'public',
  server: {
    // In Docker, Vite runs on port 3000 (nginx proxies from 5173)
    // In local dev/test, Vite runs directly on port 5173
    port: process.env.IN_DOCKER === 'true' ? 3000 : 5173,
    host: true,
    fs: {
      // Allow serving files from dist-apps
      allow: ['..'],
    },
    // Ignore dist-apps and apps/ from Vite's HMR — apps-builder handles those independently
    watch: {
      ignored: ['**/dist-apps/**', '**/apps/**'],
    },
    // In Docker, client connects to nginx port 5173, not internal Vite port 3000
    hmr:
      process.env.IN_DOCKER === 'true'
        ? {
            clientPort: 5173,
            protocol: 'ws',
          }
        : undefined,
  },
  // Configure static file serving for dist-apps
  preview: {
    // In preview mode, serve dist-apps from dist directory
  },
  build: {
    // app-dos (~390KB gzip) and app-notepad (~165KB gzip) include Mantine/TipTap because
    // Rolldown does not honour manualChunks vendor splits for dynamically-imported chunks.
    // Both are lazy-loaded so they don't affect initial load time.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        sourcemap: false,
        manualChunks(id) {
          // ═══════════════════════════════════════════════════════════════════
          // VENDOR CHUNKS
          // ═══════════════════════════════════════════════════════════════════

          // xterm is large (~300KB), used only in Docker Terminal app
          if (id.includes('@xterm/') || id.includes('xterm.css')) {
            return 'xterm';
          }

          // Icons - loaded on demand across the app
          if (id.includes('react-icons/vsc')) {
            return 'icons-vsc';
          }
          if (id.includes('react-icons/fc')) {
            return 'icons-fc';
          }
          if (id.includes('react-icons/fi')) {
            return 'icons-fi';
          }

          // Core dependencies
          if (
            id.includes('@mantine/core') ||
            id.includes('@mantine/hooks') ||
            id.includes('@mantine/dates')
          ) {
            return 'mantine';
          }
          if (id.includes('framer-motion')) {
            return 'motion';
          }

          // Editor
          if (id.includes('@tiptap')) {
            return 'tiptap';
          }

          // ═══════════════════════════════════════════════════════════════════
          // APP CHUNKS
          // ═══════════════════════════════════════════════════════════════════

          if (id.includes('/Apps/NotesApp/')) {
            return 'app-notepad';
          }
          if (id.includes('/Apps/MenuEditApp/')) {
            return 'app-menuedit';
          }
          if (id.includes('/Apps/CalendarApp/')) {
            return 'app-calendar';
          }
          if (id.includes('/Apps/DosEmulatorApp/')) {
            return 'app-dos';
          }
          if (id.includes('/Apps/DeviceInfoApp/')) {
            return 'app-device-info';
          }
          if (id.includes('/Apps/StorybookApp/')) {
            return 'app-storybook';
          }
          if (id.includes('/Apps/TerminalApp/')) {
            return 'app-terminal';
          }
          // ExternalLinkApp is a simple component, keep it separate from shared code
          if (id.includes('/Shared/ExternalLinkApp/')) {
            return 'ExternalLinkApp';
          }
          // Linkedin and Github apps both use ExternalLinkApp - group them together
          if (id.includes('/Apps/LinkekinApp/')) {
            return 'external-link-apps';
          }
          if (id.includes('/Apps/GithubApp/')) {
            return 'external-link-apps';
          }
        },
      },
      onwarn(warning, defaultHandler) {
        // gray-matter uses eval internally — nothing we can fix in third-party code
        if (warning.code === 'EVAL' && warning.id?.includes('gray-matter')) return;
        defaultHandler(warning);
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
      '@fde-desktop/fde-core-test': resolve(__dirname, 'packages/core/src/test'),
      '@fde-desktop/fde-core-test/*': resolve(__dirname, 'packages/core/src/test/*'),
      '@fde-desktop/fde-core-playwright': resolve(
        __dirname,
        'packages/core/src/test/playwright.ts',
      ),
    },
  },
});
