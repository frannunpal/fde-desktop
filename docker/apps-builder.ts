#!/usr/bin/env bun
// apps-builder.ts - Build and watch independent apps for fde-desktop
// Usage: bun run docker/apps-builder.ts [--watch] [--clean]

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

const appHashCache = new Map<string, string>();
// Tracks which app IDs have been registered with the HMR server.
const registeredAppIds = new Set<string>();
// Tracks which app IDs are currently being built — prevents duplicate concurrent builds.
const buildsInProgress = new Set<string>();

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

function computeAppHash(app: AppEntry): string {
  const hash = createHash('md5');

  const manifestPath = join(app.dir, 'manifest.json');
  if (existsSync(manifestPath)) {
    hash.update(readFileSync(manifestPath));
  }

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

  hashDirectory(join(app.dir, 'src'));

  const pkgPath = join(app.dir, 'package.json');
  if (existsSync(pkgPath)) hash.update(readFileSync(pkgPath));

  const vitePath = join(app.dir, 'vite.config.ts');
  if (existsSync(vitePath)) hash.update(readFileSync(vitePath));

  return hash.digest('hex');
}

function hasAppChanged(app: AppEntry): boolean {
  const currentHash = computeAppHash(app);
  const prevHash = appHashCache.get(app.id);
  if (currentHash !== prevHash) {
    appHashCache.set(app.id, currentHash);
    return true;
  }
  return false;
}

async function broadcastHMR(payload: object): Promise<void> {
  try {
    const response = await fetch(`http://localhost:${HMR_PORT}/api/hmr/broadcast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      info(`HMR notification sent: ${JSON.stringify(payload)}`);
    } else {
      warn(`HMR notification failed: ${response.status}`);
    }
  } catch (err) {
    info(`HMR server not available: ${err}`);
  }
}

function buildAppManifestEntry(app: AppEntry) {
  return {
    id: app.id,
    name: app.manifest.name || app.id,
    version: app.manifest.version || '1.0.0',
    icon: app.manifest.icon || '📦',
    entry: `${app.id}/index.js`,
    window: app.manifest.window || {},
  };
}

async function notifyHMRAppRegistered(app: AppEntry): Promise<void> {
  await broadcastHMR({
    type: 'app-registered',
    appId: app.id,
    timestamp: Date.now(),
    manifest: buildAppManifestEntry(app),
  });
}

async function notifyHMRAppUnregistered(appId: string): Promise<void> {
  await broadcastHMR({ type: 'app-unregistered', appId, timestamp: Date.now() });
}

async function notifyHMRSync(appId: string): Promise<void> {
  await broadcastHMR({ type: 'reload', appId, timestamp: Date.now() });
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

export type Framework = 'react';

export function detectFramework(_appDir: string): Framework {
  return 'react';
}

export function generateViteConfig(appId: string, outputDir: string): string {
  return `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';

export default defineConfig({
  base: '',
  define: {
    '__APP_ID__': JSON.stringify(process.env.VITE_APP_ID || '${appId}'),
  },
  plugins: [
    // @ts-expect-error - Vite version compatibility
    cssInjectedByJsPlugin(),
    react(),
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

export function validateAppId(appId: string, appDir: string): { valid: boolean; error?: string } {
  if (!appId || appId.trim() === '') {
    return { valid: false, error: 'App ID is empty' };
  }

  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/.test(appId)) {
    return {
      valid: false,
      error: `Invalid app ID format: "${appId}". Use lowercase letters, numbers, and hyphens only. Must start and end with alphanumeric.`,
    };
  }

  if (appId.length > 64) {
    return { valid: false, error: `App ID too long: ${appId.length} characters (max 64)` };
  }

  const mainTsPath = join(appDir, 'src', 'main.ts');
  if (existsSync(mainTsPath)) {
    const mainContent = readFileSync(mainTsPath, 'utf-8');
    const importMatch = mainContent.match(/^(?:import|export).+from/gm);
    const codeWithoutImports = importMatch
      ? mainContent.replace(/^(?:import|export).+from.*/gm, '')
      : mainContent;
    const hardcodedIdMatch = codeWithoutImports.match(/['"]([a-z][a-z0-9-]*[a-z0-9])['"]/g);
    if (hardcodedIdMatch) {
      for (const match of hardcodedIdMatch) {
        const extractedId = match.replace(/['"]/g, '');
        if (
          extractedId !== appId &&
          extractedId.length >= 2 &&
          !['app', 'apps'].includes(extractedId)
        ) {
          warn(
            `Potential hardcoded app ID found in main.ts: "${extractedId}". Ensure __APP_ID__ is used instead.`,
          );
        }
      }
    }
    if (!mainContent.includes('__APP_ID__')) {
      warn(`main.ts does not use __APP_ID__. App may fail to register with desktop.`);
    }
  }

  return { valid: true };
}

/**
 * Run a command as a subprocess. Kills the process if it exceeds timeoutMs.
 * Collects stderr for error reporting. stdout is inherited (visible in logs).
 */
async function spawnCommand(
  cmd: string,
  args: string[],
  cwd: string,
  env?: Record<string, string>,
  timeoutMs = 120000,
): Promise<{ exitCode: number; stderr: string }> {
  const proc = Bun.spawn([cmd, ...args], {
    cwd,
    env: { ...process.env, ...env },
    stdout: 'inherit',
    stderr: 'pipe',
  });

  // Kill the process if it hangs beyond the timeout
  const timer = setTimeout(() => {
    warn(`spawnCommand timeout (${timeoutMs}ms): killing ${cmd} ${args.join(' ')}`);
    proc.kill();
  }, timeoutMs);

  const [exitCode, stderr] = await Promise.all([proc.exited, new Response(proc.stderr).text()]);
  clearTimeout(timer);

  return { exitCode, stderr };
}

/**
 * Poll until create-app.sh has finished scaffolding the app.
 * The last step is `bun add -D vite-plugin-css-injected-by-js`, so we wait
 * for that package to appear in node_modules before attempting a build.
 */
async function waitForScaffolding(appId: string, maxWaitMs = 120000): Promise<boolean> {
  const appDir = join(APPS_DIR, appId);
  const manifestPath = join(appDir, 'manifest.json');
  const cssPluginPath = join(appDir, 'node_modules', 'vite-plugin-css-injected-by-js');
  const start = Date.now();

  while (Date.now() - start < maxWaitMs) {
    if (!existsSync(appDir)) {
      log(`App ${appId}: directory removed during scaffolding wait — aborting`);
      return false;
    }
    if (existsSync(manifestPath) && existsSync(cssPluginPath)) {
      return true;
    }
    await new Promise(r => setTimeout(r, 2000));
  }

  warn(`App ${appId}: scaffolding wait timed out after ${maxWaitMs}ms`);
  return false;
}

async function buildApp(app: AppEntry): Promise<boolean> {
  const validation = validateAppId(app.id, app.dir);
  if (!validation.valid) {
    error(`Invalid app ID: ${validation.error}`);
    return false;
  }

  log(`Building: ${app.id}`);

  const outputDir = join(DIST_DIR, app.id);
  mkdirSync(outputDir, { recursive: true });

  // Install dependencies if package.json exists but node_modules doesn't yet
  if (app.hasOwnDeps) {
    const nmDir = join(app.dir, 'node_modules');
    if (existsSync(nmDir)) {
      log(`Dependencies already installed for ${app.id}, skipping bun install`);
    } else {
      log(`Installing dependencies for ${app.id}...`);
      const { exitCode, stderr } = await spawnCommand('bun', ['install'], app.dir);
      if (exitCode !== 0) {
        // bun has a known FileNotFound bug with react-dom cjs files — it copies
        // the package but throws. Check if node_modules actually got populated.
        if (existsSync(nmDir)) {
          warn(
            `bun install reported an error for ${app.id} but node_modules exists — continuing: ${stderr}`,
          );
        } else {
          error(`Failed to install dependencies for ${app.id}: ${stderr}`);
          return false;
        }
      } else {
        log(`Dependencies installed for ${app.id} ✓`);
      }
    }
  }

  // create-app.sh writes vite.config.ts with the correct outDir already.
  // Only generate one if it's completely missing (e.g. hand-crafted apps).
  if (!app.hasViteConfig) {
    log(`Generating vite.config.ts for ${app.id}...`);
    const config = generateViteConfig(app.id, outputDir);
    writeFileSync(join(app.dir, 'vite.config.ts'), config);
  }

  log(`Compiling ${app.id}...`);
  const { exitCode: buildExit, stderr: buildStderr } = await spawnCommand(
    'bunx',
    ['vite', 'build'],
    app.dir,
    { VITE_APP_ID: app.id },
  );
  if (buildExit !== 0) {
    error(`Failed to build ${app.id}:\n${buildStderr}`);
    return false;
  }

  copyFileSync(join(app.dir, 'manifest.json'), join(outputDir, 'manifest.json'));

  const assetsDir = join(app.dir, 'assets');
  if (existsSync(assetsDir)) {
    const destAssets = join(outputDir, 'assets');
    mkdirSync(destAssets, { recursive: true });
    try {
      for (const file of readdirSync(assetsDir)) {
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
    apps: apps.map(buildAppManifestEntry),
  };

  mkdirSync(DIST_DIR, { recursive: true });
  writeFileSync(join(DIST_DIR, 'apps-manifest.json'), JSON.stringify(manifest, null, 2));

  log(`Generated manifest with ${apps.length} apps`);
}

function clean(): void {
  log(`Cleaning ${DIST_DIR}...`);

  if (existsSync(DIST_DIR)) {
    try {
      const entries = readdirSync(DIST_DIR, { withFileTypes: true });
      for (const entry of entries) {
        const path = join(DIST_DIR, entry.name);
        if (entry.isDirectory()) {
          execSync(`rm -rf "${path}"`);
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

/**
 * Initiate a build for a newly detected app directory.
 * Uses buildsInProgress to prevent duplicate concurrent builds of the same app.
 */
async function buildNewApp(appId: string): Promise<void> {
  if (buildsInProgress.has(appId)) {
    info(`Build already in progress for ${appId} — skipping duplicate trigger`);
    return;
  }
  buildsInProgress.add(appId);

  try {
    const ready = await waitForScaffolding(appId);
    if (!ready) return;

    const app = discoverApps().find(a => a.id === appId);
    if (!app) {
      error(`App ${appId}: directory exists but no valid manifest.json — skipping build`);
      return;
    }

    if (await buildApp(app)) {
      generateManifest(discoverApps());
      if (!registeredAppIds.has(appId)) {
        registeredAppIds.add(appId);
        await notifyHMRAppRegistered(app);
      }
    } else {
      error(`Build failed for ${appId} — manifest not updated`);
    }
  } finally {
    buildsInProgress.delete(appId);
  }
}

async function watch(): Promise<void> {
  // chokidar is an optional runtime dependency with dynamic import
  // biome-ignore lint/suspicious/noExplicitAny: Required for optional chokidar import
  let chokidar: any;
  try {
    // @ts-expect-error - chokidar is an optional runtime dep, no type declarations needed
    chokidar = await import('chokidar');
  } catch {
    warn('chokidar not installed — falling back to 5-second polling');
    await watchWithPolling();
    return;
  }

  log('Watching for changes with chokidar...');

  const watcher = chokidar.watch(APPS_DIR, {
    // Ignore dotfiles and node_modules — watching node_modules triggers EINVAL
    // (exceeds inotify watchers limit) and causes spurious events during bun install
    ignored: [/(^|[/\\])\./, '**/node_modules/**'],
    persistent: true,
    awaitWriteFinish: true,
    // Docker bind-mounts use overlayfs where inotify doesn't fire for new subdirectories.
    // usePolling ensures addDir/unlinkDir events are detected reliably in Docker.
    usePolling: true,
    interval: 2000,
  });

  const getAppIdFromPath = (filePath: string): string | null => {
    const parts = filePath.split(/[/\\]/);
    const appsIndex = parts.lastIndexOf('apps');
    if (appsIndex === -1 || appsIndex + 1 >= parts.length) return null;
    return parts[appsIndex + 1] || null;
  };

  watcher.on('addDir', (filePath: string) => {
    const appId = getAppIdFromPath(filePath);
    if (!appId || filePath !== join(APPS_DIR, appId)) return;
    log(`New app directory detected: ${appId}`);
    void buildNewApp(appId);
  });

  watcher.on('unlinkDir', (filePath: string) => {
    const appId = getAppIdFromPath(filePath);
    if (!appId || filePath !== join(APPS_DIR, appId)) return;
    log(`App directory removed: ${appId}`);
    registeredAppIds.delete(appId);
    generateManifest(discoverApps());
    void notifyHMRAppUnregistered(appId);
  });

  watcher.on('change', (filePath: string) => {
    const appId = getAppIdFromPath(filePath);
    if (!appId) return;
    if (buildsInProgress.has(appId)) return;
    void (async () => {
      const app = discoverApps().find(a => a.id === appId);
      if (app && hasAppChanged(app)) {
        log(`Change detected in ${appId}`);
        buildsInProgress.add(appId);
        try {
          if (await buildApp(app)) {
            generateManifest(discoverApps());
            await notifyHMRSync(appId);
          }
        } finally {
          buildsInProgress.delete(appId);
        }
      }
    })();
  });

  process.on('SIGINT', () => {
    log('Stopping watcher...');
    watcher.close();
    process.exit(0);
  });

  log('Press Ctrl+C to stop');
}

async function watchWithPolling(): Promise<void> {
  log('Using hash-based polling (5 second interval)...');

  setInterval(async () => {
    const currentApps = discoverApps();
    const currentIds = new Set(currentApps.map(a => a.id));

    // Detect new apps
    for (const app of currentApps) {
      if (!registeredAppIds.has(app.id) && !buildsInProgress.has(app.id)) {
        log(`New app detected (poll): ${app.id}`);
        void buildNewApp(app.id);
      }
    }

    // Detect removed apps
    let changed = false;
    for (const appId of [...registeredAppIds]) {
      if (!currentIds.has(appId)) {
        log(`App removed (poll): ${appId}`);
        registeredAppIds.delete(appId);
        await notifyHMRAppUnregistered(appId);
        changed = true;
      }
    }

    // Detect changes in existing apps
    for (const app of currentApps) {
      if (registeredAppIds.has(app.id) && !buildsInProgress.has(app.id) && hasAppChanged(app)) {
        log(`Change detected (poll): ${app.id}`);
        buildsInProgress.add(app.id);
        try {
          if (await buildApp(app)) {
            changed = true;
            await notifyHMRSync(app.id);
          }
        } finally {
          buildsInProgress.delete(app.id);
        }
      }
    }

    if (changed) generateManifest(currentApps);
  }, 5000);
}

function showHelp(): void {
  console.log(`
Usage: bun run docker/apps-builder.ts [OPTIONS]

Options:
  --watch    Watch for changes and rebuild apps
  --clean    Clean dist-apps directory before building
  --help     Show this help message

Environment Variables:
  APPS_PATH  Path to apps directory (default: ./apps)
  APPS_DIST  Path to output directory (default: ./dist-apps)
  VERBOSE    Enable verbose output (default: false)
`);
}

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    showHelp();
    process.exit(0);
  }

  log('Starting apps builder...');
  info(`Apps directory: ${APPS_DIR}`);
  info(`Output directory: ${DIST_DIR}`);

  if (CLEAN_MODE) {
    clean();
  }

  mkdirSync(DIST_DIR, { recursive: true });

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
      return;
    }
  } else {
    log(`Found ${apps.length} app(s): ${apps.map(a => a.id).join(', ')}`);

    let successCount = 0;
    for (const app of apps) {
      if (await buildApp(app)) {
        successCount++;
        registeredAppIds.add(app.id);
      }
    }

    generateManifest(apps);
    log(`Build complete: ${successCount}/${apps.length} apps built`);
  }

  if (WATCH_MODE) {
    await watch();
  }
}

main();
