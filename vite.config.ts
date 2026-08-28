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

function removeCrossoriginPlugin() {
  return {
    name: 'remove-crossorigin',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html: string): string {
        return html.replace(/\s+crossorigin(="[^"]*")?/g, '');
      },
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    manifestShaPlugin(),
    copyDistAssetsPlugin(),
    wikiPrettyUrlsPlugin(),
    removeCrossoriginPlugin(),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __PROD__: JSON.stringify(process.env.NODE_ENV === 'production'),
    'process.env': {},
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV ?? 'development'),
    global: 'globalThis',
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
    // Bundle optimization: separate vendor and shared chunks using Rolldown's codeSplitting
    // See: https://rolldown.rs/reference/outputoptions.codesplitting
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        sourcemap: false,
        codeSplitting: {
          minSize: 10000, // 10KB minimum for shared chunks
          minShareCount: 2, // Modules in 2+ chunks get separated
          groups: [
            // ═══════════════════════════════════════════════════════════════════
            // VENDOR CHUNKS (Priority: Highest - must be assigned first)
            // ═══════════════════════════════════════════════════════════════════
            {
              name: 'react-vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'mantine',
              test: /[\\/]node_modules[\\/]@mantine[\\/]/,
              priority: 25,
            },
            {
              name: 'tiptap',
              test: /@tiptap/,
              priority: 25,
            },
            {
              name: 'tanstack-query',
              test: /[\\/]node_modules[\\/]@tanstack[\\/]react-query[\\/]/,
              priority: 20,
            },
            {
              name: 'motion',
              test: /[\\/]node_modules[\\/]framer-motion[\\/]/,
              priority: 20,
            },
            {
              name: 'icons-vsc',
              test: /[\\/]node_modules[\\/]react-icons[\\/]vsc/,
              priority: 15,
            },
            {
              name: 'icons-fc',
              test: /[\\/]node_modules[\\/]react-icons[\\/]fc/,
              priority: 15,
            },
            {
              name: 'icons-fi',
              test: /[\\/]node_modules[\\/]react-icons[\\/]fi/,
              priority: 15,
            },
            {
              name: 'xterm',
              test: /[\\/]node_modules[\\/]@xterm[\\/]/,
              priority: 20,
            },
            // ═══════════════════════════════════════════════════════════════════
            // SHARED UTILITIES (Priority: Medium - shared across apps)
            // ═══════════════════════════════════════════════════════════════════
            {
              name: 'shared-utils',
              test: /[\\/]packages[\\/]core[\\/](stores|utils|hooks)[\\/]/,
              priority: 10,
              minSize: 5000,
            },
            // Three.js (heavy - lazy load separately)
            {
              name: 'three',
              test: /[\\/]node_modules[\\/]three[\\/]/,
              priority: 10,
              minSize: 1000,
            },
            {
              name: 'shared-components',
              test: /[\\/]packages[\\/]core[\\/]components[\\/]Shared[\\/]/,
              priority: 8,
              minSize: 3000,
            },
            // ═══════════════════════════════════════════════════════════════════
            // APP CHUNKS (Priority: Low - app-specific code)
            // ═══════════════════════════════════════════════════════════════════
            {
              name: 'app-notepad',
              test: /[\\/]Apps[\\/]NotesApp[\\/]/,
              priority: 5,
            },
            {
              name: 'app-dos',
              test: /[\\/]Apps[\\/]DosEmulatorApp[\\/]/,
              priority: 5,
            },
            {
              name: 'app-device-info',
              test: /[\\/]Apps[\\/]DeviceInfoApp[\\/]/,
              priority: 5,
            },
            {
              name: 'app-calendar',
              test: /[\\/]Apps[\\/]CalendarApp[\\/]/,
              priority: 5,
            },
            {
              name: 'app-menuedit',
              test: /[\\/]Apps[\\/]MenuEditApp[\\/]/,
              priority: 5,
            },
            {
              name: 'app-storybook',
              test: /[\\/]Apps[\\/]StorybookApp[\\/]/,
              priority: 5,
            },
            {
              name: 'app-terminal',
              test: /[\\/]Apps[\\/]TerminalApp[\\/]/,
              priority: 5,
            },
            {
              name: 'ExternalLinkApp',
              test: /[\\/]Shared[\\/]ExternalLinkApp[\\/]/,
              priority: 5,
            },
            // ═══════════════════════════════════════════════════════════════════
            // PACKAGE CHUNKS (apps from workspace packages)
            // ═══════════════════════════════════════════════════════════════════
            {
              name: 'cities',
              test: /[\\/]packages[\\/]cities[\\/]/,
              priority: 5,
            },
            {
              name: 'ink',
              test: /[\\/]packages[\\/]ink[\\/]/,
              priority: 5,
            },
            {
              name: 'hvac',
              test: /[\\/]packages[\\/]hvac[\\/]/,
              priority: 5,
            },
            // ═══════════════════════════════════════════════════════════════════
            // FALLBACK VENDOR (Priority: Lowest - catch remaining node_modules)
            // ═══════════════════════════════════════════════════════════════════
            {
              name: 'vendor',
              test: /[\\/]node_modules[\\/]/,
              priority: 1,
            },
          ],
        },
        manualChunks(id) {
          // xterm CSS
          if (id.includes('xterm.css')) {
            return 'xterm';
          }
        },
      },
      onwarn(warning, defaultHandler) {
        if (warning.code === 'EVAL' && warning.id?.includes('gray-matter')) return;
        defaultHandler(warning);
      },
    },
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react-redux', 'redux'],
    alias: {
      '@': resolve(__dirname, 'src'),
      '@domain': resolve(__dirname, 'src/Domain'),
      '@application': resolve(__dirname, 'src/Application'),
      '@infrastructure': resolve(__dirname, 'src/Infrastructure'),
      '@presentation': resolve(__dirname, 'src/Presentation'),
      '@shared': resolve(__dirname, 'src/Shared'),
      '@fde-desktop/fde-core': resolve(__dirname, 'packages/core/src/index.ts'),
      '@fde-desktop/chat': resolve(__dirname, 'packages/chat/src/index.ts'),
      '@fde-desktop/cities': resolve(__dirname, 'packages/cities/src'),
      '@fde-desktop/ink/Integration/InkChatApp': resolve(
        __dirname,
        'packages/ink/src/Integration/InkChatApp.tsx',
      ),
      '@fde-desktop/ink/Integration/InkChatAppMenuBar': resolve(
        __dirname,
        'packages/ink/src/Integration/InkChatAppMenuBar.tsx',
      ),
      '@fde-desktop/ink': resolve(__dirname, 'packages/ink/src/index.ts'),
      '@fde-desktop/hvac/Presentation/Components/HvacApp': resolve(
        __dirname,
        'packages/hvac/src/Presentation/Components/HvacApp/index.ts',
      ),
      '@fde-desktop/hvac/Presentation/Components/HvacTheatreApp': resolve(
        __dirname,
        'packages/hvac/src/Presentation/Components/HvacTheatreApp/index.ts',
      ),
      '@fde-desktop/hvac': resolve(__dirname, 'packages/hvac/src/index.ts'),
      '@fde-desktop/fde-core-test': resolve(__dirname, 'packages/core/src/test'),
      '@fde-desktop/fde-core-test/*': resolve(__dirname, 'packages/core/src/test/*'),
      '@fde-desktop/fde-core-playwright': resolve(
        __dirname,
        'packages/core/src/test/playwright.ts',
      ),
      assert: 'assert',
    },
  },
});
