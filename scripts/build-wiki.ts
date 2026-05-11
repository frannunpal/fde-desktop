#!/usr/bin/env bun
/**
 * Build script for Quartz wiki using Docker.
 *
 * Quartz source is NOT committed to this repo. At build time:
 *   1. Clone jackyzha0/quartz to a temp dir (or reuse if already cloned)
 *   2. Build a local Docker image from the official Quartz Dockerfile
 *   3. Run the container with wiki/ mounted as content
 *   4. Copy compiled output to public/wiki/
 *
 * Usage:
 *   bun run build:wiki              # Development (baseUrl: localhost:5173/wiki)
 *   bun run build:wiki:prod         # Production (baseUrl: frannunpal.github.io/wiki)
 *   WIKI_ENV=production bun run build:wiki  # Also production
 *   NOWIKI=true bun run build:wiki  # Skip wiki build entirely
 */

import { execSync, execFileSync } from 'child_process';
import { existsSync, mkdirSync, rmSync, copyFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';

const QUARTZ_REPO = 'https://github.com/jackyzha0/quartz.git';
const QUARTZ_BRANCH = 'v4';
const QUARTZ_IMAGE_TAG = 'fde-quartz-wiki';
const CONTAINER_NAME = 'quartz-wiki-build';
const QUARTZ_CLONE_DIR = resolve(tmpdir(), 'fde-quartz-src');

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const WIKI_DIR = resolve(ROOT_DIR, 'wiki');
const PUBLIC_WIKI_DIR = resolve(ROOT_DIR, 'public/wiki');

// Allow skipping wiki build entirely
if (process.env.NOWIKI === 'true') {
  console.log('⏭️  NOWIKI=true — skipping wiki build');
  process.exit(0);
}

// Detect production mode: --prod flag, WIKI_ENV=production, or CI=true
const isProduction =
  process.argv.includes('--prod') ||
  process.env.WIKI_ENV === 'production' ||
  process.env.CI === 'true';

const wikiEnv = isProduction ? 'production' : 'development';
console.log(`🏗️  Building wiki in ${wikiEnv} mode`);

if (!existsSync(WIKI_DIR)) {
  console.error(`❌ wiki/ directory not found at ${WIKI_DIR}`);
  process.exit(1);
}

// Clone or reuse Quartz source in /tmp — reset any modifications left by previous runs
if (!existsSync(QUARTZ_CLONE_DIR)) {
  console.log('📥 Cloning Quartz source...');
  execSync(`git clone --depth=1 --branch ${QUARTZ_BRANCH} ${QUARTZ_REPO} ${QUARTZ_CLONE_DIR}`, {
    stdio: 'inherit',
  });
} else {
  console.log('♻️  Reusing Quartz clone (resetting local changes)...');
  execSync(`git -C ${QUARTZ_CLONE_DIR} checkout -- .`, { stdio: 'inherit' });
}

// Copy our quartz.config.ts so baseUrl and plugins are applied correctly
const quartzConfigSrc = resolve(WIKI_DIR, 'quartz.config.ts');
if (existsSync(quartzConfigSrc)) {
  copyFileSync(quartzConfigSrc, resolve(QUARTZ_CLONE_DIR, 'quartz.config.ts'));
}

// Build local Docker image from official Quartz Dockerfile
console.log('🐳 Building Quartz Docker image...');
execSync(`docker build -t ${QUARTZ_IMAGE_TAG} ${QUARTZ_CLONE_DIR}`, { stdio: 'inherit' });

// Remove any leftover container from a previous failed run
execSync(`docker rm -f ${CONTAINER_NAME} 2>/dev/null || true`, { stdio: 'ignore' });

console.log('🔨 Building wiki with Quartz...');
try {
  execFileSync(
    'docker',
    [
      'run',
      '--name',
      CONTAINER_NAME,
      '-e',
      `WIKI_ENV=${wikiEnv}`,
      '-e',
      `CI=${process.env.CI || ''}`,
      '-v',
      `${WIKI_DIR}:/usr/src/app/content:ro`,
      QUARTZ_IMAGE_TAG,
      'npx',
      'quartz',
      'build',
    ],
    { stdio: 'inherit' },
  );
} catch {
  console.error('❌ Quartz build failed');
  execSync(`docker rm -f ${CONTAINER_NAME} 2>/dev/null || true`, { stdio: 'ignore' });
  process.exit(1);
}

// Copy compiled output from container to public/wiki/
console.log('📁 Copying output to public/wiki/...');

rmSync(PUBLIC_WIKI_DIR, { recursive: true, force: true });
mkdirSync(PUBLIC_WIKI_DIR, { recursive: true });

try {
  execSync(`docker cp ${CONTAINER_NAME}:/usr/src/app/public/. ${PUBLIC_WIKI_DIR}`, {
    stdio: 'inherit',
  });
} finally {
  execSync(`docker rm -f ${CONTAINER_NAME} 2>/dev/null || true`, { stdio: 'ignore' });
}

console.log('✅ Wiki built and copied to public/wiki/');
