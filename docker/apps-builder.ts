#!/usr/bin/env bun
// apps-builder.js - Build independent apps for fran-desktop
// No requiere jq ni bash - usa Bun para JSON
// Usage: bun run docker/apps-builder.js [--watch] [--clean]

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  copyFileSync,
  unlinkSync,
} from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';
import { createHash } from 'crypto';

const APPS_DIR = process.env.APPS_PATH || join(import.meta.dir, '..', 'apps');
const DIST_DIR = process.env.APPS_DIST || join(import.meta.dir, '..', 'dist-apps');
const WATCH_MODE = process.argv.includes('--watch');
const CLEAN_MODE = process.argv.includes('--clean');
const VERBOSE = process.env.VERBOSE === 'true';
const HMR_PORT = process.env.HMR_PORT || '3001';

// Cache of file hashes for change detection
// Cache of app hashes for polling mode
const appHashCache = new Map<string, string>();

function log(msg: string) {
  console.log(`\x1b[32m[Builder]\x1b[0m ${msg}`);
}

function error(msg: string) {
  console.error(`\x1b[31m[Builder] ERROR:\x1b[0m ${msg}`);
}

function warn(msg: string) {
  console.warn(`\x1b[33m[Builder] WARN:\x1b[0m ${msg}`);
}

function info(msg: string) {
  if (VERBOSE) {
    console.log(`\x1b[34m[Builder]\x1b[0m ${msg}`);
  }
}

interface AppManifest {
  id?: string;
  name?: string;
  version?: string;
  icon?: string;
  iconUrl?: string;
  description?: string;
  author?: string;
  window?: {
    defaultWidth?: number;
    defaultHeight?: number;
    minWidth?: number | false;
    minHeight?: number | false;
    canMaximize?: boolean;
    alwaysOnTop?: boolean;
  };
}

interface AppEntry {
  id: string;
  dir: string;
  manifest: AppManifest;
  hasOwnDeps: boolean;
  hasViteConfig: boolean;
}

interface AppsManifest {
  version: string;
  generated: string;
  apps: Array<{
    id: string;
    name: string;
    version: string;
    icon: string;
    entry: string;
    window: Record<string, unknown>;
  }>;
}

// Compute hash of all source files in an app
function computeAppHash(app: AppEntry): string {
  const hash = createHash('md5');

  // Hash manifest
  const manifestPath = join(app.dir, 'manifest.json');
  if (existsSync(manifestPath)) {
    hash.update(readFileSync(manifestPath));
  }

  // Recursively hash all files in src/
  function hashDirectory(dir: string): void {
    if (!existsSync(dir)) return;

    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        hashDirectory(path);
      } else if (
        entry.isFile() &&
        !entry.name.endsWith('.test.ts') &&
        !entry.name.endsWith('.test.tsx')
      ) {
        hash.update(readFileSync(path));
      }
    }
  }

  const srcDir = join(app.dir, 'src');
  hashDirectory(srcDir);

  // Hash package.json if exists
  const pkgPath = join(app.dir, 'package.json');
  if (existsSync(pkgPath)) {
    hash.update(readFileSync(pkgPath));
  }

  // Hash vite.config if exists
  const vitePath = join(app.dir, 'vite.config.ts');
  if (existsSync(vitePath)) {
    hash.update(readFileSync(vitePath));
  }

  return hash.digest('hex');
}

// Check if app has changed since last build
function hasAppChanged(app: AppEntry): boolean {
  const currentHash = computeAppHash(app);
  const prevHash = appHashCache.get(app.id);

  if (currentHash !== prevHash) {
    appHashCache.set(app.id, currentHash);
    return true;
  }
  return false;
}

// Notify HMR server about app reload
async function notifyHMRSync(appId: string): Promise<void> {
  try {
    const response = await fetch(`http://localhost:${HMR_PORT}/api/hmr/broadcast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'reload',
        appId,
        timestamp: Date.now(),
      }),
    });

    if (response.ok) {
      info(`HMR notification sent for ${appId}`);
    } else {
      warn(`HMR notification failed for ${appId}: ${response.status}`);
    }
  } catch (err) {
    // HMR server might not be running, that's OK
    info(`HMR server not available: ${err}`);
  }
}

function discoverApps(): AppEntry[] {
  const apps: AppEntry[] = [];

  if (!existsSync(APPS_DIR)) {
    warn(`Apps directory not found: ${APPS_DIR}`);
    return apps;
  }

  const entries = readdirSync(APPS_DIR, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.')) continue;

    const manifestPath = join(APPS_DIR, entry.name, 'manifest.json');
    if (!existsSync(manifestPath)) {
      warn(`Skipping ${entry.name}: no manifest.json`);
      continue;
    }

    let manifest: AppManifest;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    } catch (err) {
      error(`Invalid JSON in ${entry.name}/manifest.json: ${err}`);
      continue;
    }

    apps.push({
      id: entry.name,
      dir: join(APPS_DIR, entry.name),
      manifest,
      hasOwnDeps: existsSync(join(APPS_DIR, entry.name, 'package.json')),
      hasViteConfig:
        existsSync(join(APPS_DIR, entry.name, 'vite.config.ts')) ||
        existsSync(join(APPS_DIR, entry.name, 'vite.config.js')),
    });
  }

  return apps;
}

export type Framework = 'vue' | 'react' | 'preact' | 'svelte' | 'vanilla';

export function detectFramework(appDir: string): Framework {
  const pkgPath = join(appDir, 'package.json');
  if (!existsSync(pkgPath)) return 'vanilla';
  try {
    const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(pkgPath, 'utf-8'));
    const deps: Record<string, string> = { ...dependencies, ...devDependencies };
    if (deps['vue']) return 'vue';
    if (deps['preact']) return 'preact';
    if (deps['react'] || deps['react-dom']) return 'react';
    if (deps['svelte']) return 'svelte';
  } catch {
    // invalid package.json — treat as vanilla
  }
  return 'vanilla';
}

export function generateViteConfig(
  appId: string,
  outputDir: string,
  framework: Framework = 'vanilla',
): string {
  const frameworkImport: Record<Framework, string> = {
    vue: "import vue from '@vitejs/plugin-vue';",
    react: "import react from '@vitejs/plugin-react';",
    preact: "import preact from '@preact/preset-vite';",
    svelte: "import { svelte } from '@sveltejs/vite-plugin-svelte';",
    vanilla: '',
  };
  const frameworkPlugin: Record<Framework, string> = {
    vue: '    vue(),',
    react: '    react(),',
    preact: '    preact(),',
    svelte: '    svelte(),',
    vanilla: '',
  };

  const fwImport = frameworkImport[framework];
  const fwPlugin = frameworkPlugin[framework];
  const pluginsSection = fwPlugin
    ? `\n    // @ts-expect-error - Vite version compatibility\n    cssInjectedByJsPlugin(),\n${fwPlugin}`
    : `\n    // @ts-expect-error - Vite version compatibility\n    cssInjectedByJsPlugin(),`;

  return `${fwImport ? fwImport + '\n' : ''}import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

export default defineConfig({
  plugins: [${pluginsSection}
  ],
  build: {
    outDir: '${outputDir}',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'index.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});`;
}

function buildApp(app: AppEntry): boolean {
  log(`Building: ${app.id}`);

  const outputDir = join(DIST_DIR, app.id);
  mkdirSync(outputDir, { recursive: true });

  // Install dependencies if has own package.json
  if (app.hasOwnDeps) {
    info(`Installing dependencies for ${app.id}...`);
    try {
      execSync('bun install --silent', { cwd: app.dir, stdio: VERBOSE ? 'inherit' : 'pipe' });
    } catch {
      try {
        execSync('bun install', { cwd: app.dir, stdio: 'inherit' });
      } catch {
        error(`Failed to install dependencies for ${app.id}`);
        return false;
      }
    }
  }

  // Generate vite.config.ts if missing
  if (!app.hasViteConfig) {
    const framework = detectFramework(app.dir);
    info(`Generating vite.config.ts for ${app.id} (framework: ${framework})...`);
    const config = generateViteConfig(app.id, outputDir, framework);
    writeFileSync(join(app.dir, 'vite.config.ts'), config);
  }

  // Build with Vite
  info(`Compiling ${app.id}...`);
  try {
    execSync('bunx vite build --outDir ' + outputDir, {
      cwd: app.dir,
      stdio: VERBOSE ? 'inherit' : 'pipe',
    });
  } catch (err) {
    error(`Failed to build ${app.id}: ${err}`);
    return false;
  }

  // Copy manifest
  copyFileSync(join(app.dir, 'manifest.json'), join(outputDir, 'manifest.json'));

  // Copy assets if exist
  const assetsDir = join(app.dir, 'assets');
  if (existsSync(assetsDir)) {
    const destAssets = join(outputDir, 'assets');
    mkdirSync(destAssets, { recursive: true });
    try {
      const files = readdirSync(assetsDir);
      for (const file of files) {
        copyFileSync(join(assetsDir, file), join(destAssets, file));
      }
    } catch (err) {
      warn(`Could not copy assets for ${app.id}: ${err}`);
    }
  }

  log(`Built ${app.id} ✓`);
  return true;
}

function generateManifest(apps: AppEntry[]): void {
  const manifest: AppsManifest = {
    version: '1.0.0',
    generated: new Date().toISOString(),
    apps: apps.map(app => ({
      id: app.id,
      name: app.manifest.name || app.id,
      version: app.manifest.version || '1.0.0',
      icon: app.manifest.icon || '📦',
      entry: `${app.id}/index.js`,
      window: app.manifest.window || {},
    })),
  };

  mkdirSync(DIST_DIR, { recursive: true });
  writeFileSync(join(DIST_DIR, 'apps-manifest.json'), JSON.stringify(manifest, null, 2));

  log(`Generated manifest with ${apps.length} apps`);
}

function clean(): void {
  log(`Cleaning ${DIST_DIR}...`);

  if (existsSync(DIST_DIR)) {
    try {
      // Remove all contents
      const entries = readdirSync(DIST_DIR, { withFileTypes: true });
      for (const entry of entries) {
        const path = join(DIST_DIR, entry.name);
        if (entry.isDirectory()) {
          execSync(`rm -rf "${path}"`, { stdio: 'inherit' });
        } else {
          unlinkSync(path);
        }
      }
    } catch (err) {
      warn(`Could not fully clean ${DIST_DIR}: ${err}`);
    }
  }

  mkdirSync(DIST_DIR, { recursive: true });
}

async function watch(): Promise<void> {
  // Try to load chokidar
  // @ts-expect-error - chokidar is optional, we have a polling fallback
  let chokidar: typeof import('chokidar') | undefined;
  try {
    chokidar = await import('chokidar');
  } catch {
    warn('chokidar not installed, falling back to hash-based polling (5 second interval)');

    // Hash-based polling fallback (much better than always rebuilding)
    log('Using hash-based change detection...');
    setInterval(async () => {
      const apps = discoverApps();
      let hasChanges = false;

      for (const app of apps) {
        if (hasAppChanged(app)) {
          log(`Change detected in ${app.id}`);
          if (buildApp(app)) {
            hasChanges = true;
            await notifyHMRSync(app.id);
          }
        }
      }

      if (hasChanges) {
        generateManifest(apps);
      }
    }, 5000);

    return;
  }

  log('Watching for changes...');

  const watcher = chokidar.watch(APPS_DIR, {
    ignored: /(^|[/\\])\../,
    persistent: true,
    awaitWriteFinish: true,
  });

  watcher.on('change', async (filePath: string) => {
    const parts = filePath.split(/[/\\]/);
    const appsIndex = parts.indexOf('apps');
    if (appsIndex === -1 || appsIndex + 1 >= parts.length) {
      return;
    }

    const appId = parts[appsIndex + 1];
    if (appId) {
      log(`Change detected in ${appId}`);
      const app = discoverApps().find(a => a.id === appId);
      if (app && hasAppChanged(app)) {
        if (buildApp(app)) {
          generateManifest(discoverApps());
          await notifyHMRSync(appId);
        }
      }
    }
  });

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    log('Stopping watcher...');
    watcher.close();
    process.exit(0);
  });

  // Keep alive
  log('Press Ctrl+C to stop');
}

function showHelp(): void {
  console.log(`
Usage: bun run docker/apps-builder.js [OPTIONS]

Options:
  --watch    Watch for changes and rebuild apps
  --clean    Clean dist-apps directory before building
  --help     Show this help message

Environment Variables:
  APPS_PATH  Path to apps directory (default: ./apps)
  APPS_DIST  Path to output directory (default: ./dist-apps)
  VERBOSE    Enable verbose output (default: false)

Examples:
  bun run docker/apps-builder.js           # Build all apps once
  bun run docker/apps-builder.js --watch    # Build and watch for changes
  bun run docker/apps-builder.js --clean   # Clean and build
`);
}

function main(): void {
  // Handle --help
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    showHelp();
    process.exit(0);
  }

  log('Starting apps builder...');
  info(`Apps directory: ${APPS_DIR}`);
  info(`Output directory: ${DIST_DIR}`);

  // Handle --clean
  if (CLEAN_MODE) {
    clean();
  }

  // Ensure output directory exists
  mkdirSync(DIST_DIR, { recursive: true });

  // Discover apps
  const apps = discoverApps();

  if (apps.length === 0) {
    warn('No apps found');
    const manifest: AppsManifest = {
      version: '1.0.0',
      generated: new Date().toISOString(),
      apps: [],
    };
    writeFileSync(join(DIST_DIR, 'apps-manifest.json'), JSON.stringify(manifest, null, 2));

    if (!WATCH_MODE) {
      log('Build complete (no apps)');
    }
    return;
  }

  log(`Found ${apps.length} app(s): ${apps.map(a => a.id).join(', ')}`);

  // Build each app
  let successCount = 0;
  for (const app of apps) {
    if (buildApp(app)) {
      successCount++;
    }
  }

  // Generate manifest
  generateManifest(apps);

  log(`Build complete: ${successCount}/${apps.length} apps built`);

  // Watch mode
  if (WATCH_MODE) {
    watch();
  }
}

main();
