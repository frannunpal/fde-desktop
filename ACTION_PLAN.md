# Action Plan

## Overview

Three PRs:

1. **Docker Fixes** - Small fixes for Docker configuration
2. **NPM Package** - Create `@frannunpal/fde-core` package
3. **SSG/SEO** - Static site generation with vite-plugin-ssg for GitHub Pages

---

## Phase 1: Docker Fixes PR

### 1.1 docker-compose.yml

- [x] Add `image: fde-desktop-prod:latest` under `prod:` service (after line 66)

### 1.2 scripts/docker-publish.sh

- [x] Replace line 112: `env UID=$(id -u) GID=$(id -g) docker compose build prod` with multi-arch buildx command
- [x] Use: `docker buildx build --platform linux/amd64,linux/arm64 --build-arg USER_ID=$(id -u) --build-arg GROUP_ID=$(id -g) --target production -t $LOCAL_IMAGE .`

### 1.3 public/sw.js

- [x] Change line 1: `const CACHE_NAME = 'fran-desktop-v3'` → `const CACHE_NAME = 'fde-desktop-v3'`

### 1.4 docs/runtime-flags.md

- [x] Translate to English (was in Spanish)
- [x] Change line 3: "fran-desktop usa flags..." → "FDE Desktop uses runtime flags..."

### 1.4b docs/custom-apps.md

- [x] Translate architecture diagram labels to English (lines 27-38)
- [x] Fix `__FRAN_API__` → `__FDE_API__` in diagram (line 17)

### 1.4c docker/create-app.sh

- [x] Fix `__FRAN_API__` → `__FDE_API__` (lines 112, 114, 132, 135)
- [x] Fix `const fran` → `const fde` variable naming

---

## Phase 2.10: NPM Publish Setup - ✅ COMPLETE

### Package Configuration

- [x] Update `packages/core/package.json`:
  - Name: `@fde-desktop/fde-core`
  - Version: `0.3.0` (synced with root)
  - Scripts: `test`, `test:watch`, `prepublishOnly`
  - `publishConfig.access: public`

### Tests

- [x] Create `packages/core/tests/build.test.ts` - Verifies build output
- [x] Create `packages/core/tests/exports.test.ts` - Verifies all exports work (27 tests)
- [x] Create `packages/core/tests/apps.test.ts` - Verifies CORE_APPS/EXTRA_APPS (9 tests)
- [x] Total: 41 tests passing

### Configuration Files

- [x] `packages/core/vitest.config.ts` - Test configuration
- [x] `packages/core/.npmignore` - Exclude test files from npm publish

### Version Sync

- [x] `scripts/sync-package-version.js` - Syncs version from root to package
- [x] Root `package.json` script: `sync-version`

### GitHub Actions

- [x] `.github/workflows/npm-publish.yml`:
  - Trigger: `release.types == 'published'`
  - Jobs: `test` → `publish` → `notify`
  - Publishes `@fde-desktop/fde-core` to npm

- [x] `.github/workflows/release.yml`:
  - Added `Sync packages/core version` step
  - Commits both `package.json` and `packages/core/package.json`

### Required Secret

- `NPM_TOKEN` - Create in npmjs.com > Access Tokens > Generate New Token (Classic)
- Add to GitHub: Settings > Secrets and variables > Actions > New repository secret

### How to Publish

1. Create a git tag: `git tag v0.3.1 && git push --tags`
2. Create a GitHub release from the tag
3. `release.yml` runs → bumps version, creates tag
4. `npm-publish.yml` runs → tests, builds, publishes to npm
5. Package available: `npm install @fde-desktop/fde-core@0.3.1`

---

## Phase 2: NPM Package PR - ✅ COMPLETE

### 2.1 Create Package Structure

- [x] Create `packages/core/` directory
- [x] Create `packages/core/src/` subdirectories: `apps/`, `components/`, `hooks/`, `stores/`, `types/`, `utils/`, `constants/`, `domain/`, `infrastructure/`, `i18n/`
- [x] Create `packages/core/tests/` directory

### 2.2 Package Configuration

- [x] Create `packages/core/package.json` with name `@frannunpal/fde-core`
- [x] Create `packages/core/tsconfig.json` extending root tsconfig with proper includes/excludes
- [x] Create `packages/core/vite.config.ts` for library build with vite-plugin-dts
- [x] Update root `package.json` with `"workspaces": ["packages/*"]`

### 2.3 Split APPS Constant

- [x] Create `src/Shared/Constants/coreApps.ts` with CORE_APPS (9 apps)
- [x] Create `src/Shared/Constants/extraApps.ts` with EXTRA_APPS (8 apps)
- [x] Update `src/Shared/Constants/apps.ts` to combine and export both
- [x] Individual app exports: FilesApp, SettingsApp, NotepadApp, ImageViewerApp, PdfApp, UploaderApp, MenuEditApp, DeviceInfoApp, CalendarApp

### 2.4 Core Package Content

- [x] `packages/core/src/apps/index.ts` - CORE_APPS exports
- [x] `packages/core/src/stores/index.ts` - Store exports
- [x] `packages/core/src/hooks/index.ts` - Hook exports
- [x] `packages/core/src/types/index.ts` - Type exports
- [x] `packages/core/src/interfaces/index.ts` - Interface exports
- [x] `packages/core/src/utils/index.ts` - Utility exports
- [x] `packages/core/src/constants/index.ts` - Constant exports
- [x] `packages/core/src/domain/index.ts` - Domain entity exports
- [x] `packages/core/src/infrastructure/index.ts` - Infrastructure adapter exports
- [x] `packages/core/src/i18n/index.ts` - i18n setup
- [x] `packages/core/src/index.ts` - Barrel export
- [x] `packages/core/src/components/index.ts` - Note: UI components NOT exported (depend on static assets)

### 2.5 Build Configuration

- [x] Configure vite-plugin-dts with `entryRoot: 'src'`
- [x] Build succeeds with `bun run build`
- [x] `.d.ts` files generated in correct location (`dist/`)
- [x] JS bundles generated successfully

### 2.6 Tests

- [x] Update `src/Shared/Constants/apps.test.ts` for CORE_APPS/EXTRA_APPS
- [x] Create `src/Shared/Constants/coreApps.test.ts` - Core apps tests
- [x] Create `src/Shared/Constants/extraApps.test.ts` - Extra apps tests
- [x] All tests pass (35 tests)

### 2.7 Documentation

- [x] Create `packages/core/README.md` - Package usage docs
- [x] Create `docs/npm-package.md` - Integration guide

### 2.8 Verification

- [x] Build succeeds: `cd packages/core && bun run build`
- [x] Tests pass: `bun test src/Shared/Constants/*.test.ts`
- [x] Lint passes: `bun run lint`

### 2.9 Notes

- **Components NOT exported**: UI components depend on static assets (wallpapers, icons) that cannot be packaged. Consumers should create their own UI using the provided hooks, stores, and utilities.
- **i18n included**: Basic i18n setup with locale detection is included.
- **All dependencies bundled**: React peer, everything else bundled.

---

## Phase 3: SEO + Pre-rendering PR (GitHub Pages) - 🔄 IN PROGRESS

**Status:**

- ✅ Meta tags added to index.html
- ✅ robots.txt created in public/
- ✅ version.ts fixed to use `__APP_VERSION__`
- ⏳ Pre-rendering setup pending
- ⏳ Tests pending

### 3.1 Dependencies - ✅ COMPLETE

- [x] Remove from devDependencies: `vite-plugin-ssg`, `sitemap`, `@tailwindcss/vite`
- [x] Add to devDependencies: `@prerenderer/prerenderer@^1.2.5`, `@prerenderer/renderer-puppeteer@^1.2.4`, `puppeteer@^23.0.0`

### 3.2 Fix vite.config.ts - ✅ COMPLETE

- [x] Remove `import { ssgPlugin } from 'vite-plugin-ssg';` (line 3)
- [x] Remove `ssgPlugin({...})` from plugins array (lines 72-77)
- [x] Add `sourcemap: false,` in `build.rollupOptions.output`

### 3.3 Meta Tags (Open Graph) - ✅ COMPLETE

- [x] Added og:title, og:description, og:type, og:url, og:image to index.html
- [x] Added Twitter Card meta tags to index.html
- [x] Added primary meta tags (title, description)

### 3.4 robots.txt - ✅ COMPLETE

- [x] Created `public/robots.txt` with:

  ```
  User-agent: *
  Allow: /

  Sitemap: https://frannunpal.github.io/sitemap.xml
  ```

### 3.5 Version Fix - ✅ COMPLETE

- [x] Fixed `src/Shared/Constants/version.ts` to use `__APP_VERSION__` from Vite
- [x] Created `src/Shared/Constants/version.test.ts`

### 3.6 Create Pre-render Script - ✅ COMPLETE

- [x] Create `scripts/prerender.ts` with:
  - Use `@prerenderer/prerenderer` + `@prerenderer/renderer-puppeteer`
  - Render `/` route after `prerender-ready` event
  - Write `dist/index.html`
  - Generate `dist/sitemap.xml` manually

### 3.7 Update main.tsx - ✅ COMPLETE

- [x] Add `document.dispatchEvent(new Event('prerender-ready'));` after React render

### 3.8 Build Scripts - ✅ COMPLETE

- [x] Add `"prerender": "bun scripts/prerender.ts"` to package.json
- [x] Add `"build:prod": "bun run build && bun run prerender"` to package.json

### 3.9 Tests SEO/Pre-render - ✅ COMPLETE

- [x] Create `tests/e2e/sitemap.e2e.spec.ts` - Verify sitemap.xml accessible and valid
- [x] Create `tests/e2e/robots.e2e.spec.ts` - Verify robots.txt exists and allows crawling
- [x] Create `tests/visual/seo/meta-tags.visual.spec.ts` - Verify OG meta tags in HTML

### 3.10 Verification - ✅ COMPLETE

- [x] Run `bun install` (clean dependencies)
- [x] Run `bun run lint` - PASSED
- [x] Run `bun run typecheck` - PASSED
- [x] Run `bun run test:run` - PASSED (1672 tests)
- [x] Run `bun run build:prod` - PASSED (with CHROME_PATH for Playwright's Chrome)
- [x] Verify `dist/index.html` contains prerendered content
- [x] Verify `dist/sitemap.xml` exists
- [x] Docker build fixed - Updated `docker/Dockerfile`:
  - Changed `oven/bun:1.2` → `oven/bun:1.3` (match local Bun version)
  - Added `ENV PUPPETEER_SKIP_DOWNLOAD=true`
  - Removed `--frozen-lockfile` flag (lockfile varies between Bun patch versions)
- [ ] Run `bun run test:e2e` (requires running dev server)

---

## Phase 3.5: Docker Fix

### Dockerfile Updates

- [x] Change `oven/bun:1.2` → `oven/bun:1.3` in all stages
- [x] Add `ENV PUPPETEER_SKIP_DOWNLOAD=true` before deps install
- [x] Remove `--frozen-lockfile` flag (lockfile format varies between Bun versions)
- [x] Docker build passes: `bun run test:docker:setup`

---

## Phase 4: Mantine v8 → v9 Migration - ✅ COMPLETE

### Overview

When regenerating `bun.lock`, Mantine was upgraded from `^8.3.16` to `^9.0.0`. Only one breaking change affected the codebase.

### 4.1 Dependencies

- [x] Fix `node_modules/.tmp` permissions: `sudo rm -rf node_modules/.tmp`
- [x] Update `package.json`:
  - `@mantine/core`: `^8.3.16` → `^9.0.0`
  - `@mantine/dates`: `^8.3.16` → `^9.0.0`
  - `@mantine/hooks`: `^8.3.16` → `^9.0.0`
- [x] Run `PUPPETEER_SKIP_DOWNLOAD=true bun install`

### 4.2 Collapse Prop Rename (1 file)

- [x] `src/Presentation/Components/Shared/CreateItemApp/CreateItemApp.tsx` (line 166)
  - Changed: `<Collapse in={iconPickerOpen}>` → `<Collapse expanded={iconPickerOpen}>`

### 4.3 Other Breaking Changes - NOT NEEDED

The following errors from the original `errores.txt` did NOT occur after clean install:

- `Box` - Works fine in Mantine v9 (no change needed)
- `useMantineTheme` - No errors (works fine)
- `MantineThemeOverride` - No errors (works fine)
- Implicit `any` types - No errors (TypeScript happy)

**Root cause of original errors:** `node_modules/.tmp` had root permissions from Docker, causing TypeScript to fail reading package types.

### 4.4 Verification - ✅ COMPLETE

- [x] `bun run typecheck` - PASSED
- [x] `bun run lint` - PASSED
- [x] `bun run build` - PASSED
- [x] `bun run test:run` - PASSED (1672 tests)
- [x] `bun run test:docker:setup` - PASSED

---

## Phase 5: Tests Visuales Faltantes

### 5.1 Apps Core (for NPM package)

- [ ] Create `tests/visual/apps/calendar.visual.spec.ts` - CalendarApp visual snapshot
- [ ] Create `tests/visual/apps/device-info.visual.spec.ts` - DeviceInfoApp visual snapshot
- [ ] Create `tests/visual/apps/menu-edit.visual.spec.ts` - MenuEditApp visual snapshot
- [ ] Create `tests/visual/apps/uploader.visual.spec.ts` - UploaderApp visual snapshot
- [ ] Create `tests/visual/apps/pdf.visual.spec.ts` - PdfApp visual snapshot

### 5.2 E2E Apps Core

- [ ] Create `tests/e2e/calendar.e2e.spec.ts` - CalendarApp functionality
- [ ] Create `tests/e2e/device-info.e2e.spec.ts` - DeviceInfoApp functionality
- [ ] Create `tests/e2e/menu-edit.e2e.spec.ts` - MenuEditApp functionality

---

## Notes

- **No commits** - User will commit changes
- **Tests must pass** before marking task complete
- Ask before executing any commands
