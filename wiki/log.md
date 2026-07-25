# Wiki Log

> Change history and updates to the wiki.
> Last updated: 2026-07-25 | Total pages: 98

## 2026-07-19 — FDE-4 Launch readiness: deployment guides

### Added
- [[tauri-deployment]] — Native desktop installers with Tauri 2: macOS (universal .dmg + sign/notarize), Windows (.msi/.exe + Authenticode), Linux (.deb/.rpm/AppImage), plus multi-OS GitHub Actions matrix
- [[cloud-deployment]] — Cloud quickstart for Fly.io, Railway, Vercel (static), and generic container hosts; covers `/health` checks, `/app/workspace` volume, TLS, and backups

### Updated
- [[wiki/index]] — Guides section: listed tauri-deployment and cloud-deployment. Docker production entry now notes multi-arch (amd64 + arm64). Total pages 93 → 98.
- [[docker-production]] — Added "Multi-arch builds (amd64 + arm64)" section: local buildx + QEMU workflow, `scripts/docker-publish.sh` helper, host-architecture matrix, link to [[docker-publishing]] for release CI. Closes FDE-4 acceptance criterion "Deployment guides published for Docker (multi-arch: amd64 + arm64)".

## 2026-07-19 — FDE-4 Electron → Tauri documentation reconciliation

Per CEO directive ("delete all mentions to electron since we no longer deploy to that platform"). The runtime code (`packages/core/src/utils/getRuntime.ts`) already returns `'browser' | 'docker' | 'tauri'` and exports `isTauri()`; only the docs lagged.

### Updated (Electron references reconciled to Tauri)
- `public/Documents/README.md` — Runtime Detection list now shows Tauri instead of Electron.
- `public/Documents/architecture.md` — macOS DMG distribution (Tauri universal), runtime detection flow diagram + `getRuntime()` snippet, FileSystem adapter diagram (TauriFS), Terminal app note.
- `public/Documents/terminal-app.md` — "browser or Tauri mode"; runtime comment.
- `public/Documents/runtime-flags.md` — flag table and helper table now list `isTauri()` / `'tauri'`; code sample updated.
- `public/Documents/npm-package.md`, `public/Documents/npm/api-reference.md`, `public/Documents/npm/getting-started.md` — `isElectron` → `isTauri`, `'electron'` → `'tauri'`.
- `public/Documents/server-api.md` — `getRuntime()` signature and body now reflect `__TAURI__` detection.
- `public/Documents/hooks.md` — `useAppUpdate` now describes Tauri mode.
- `public/Documents/docker/architecture.md` — deps stage lists `@tauri-apps/cli`; dep-filter table replaces electron/electron-builder rows with `@tauri-apps/cli`; runtime type/snippet updated; `.dockerignore` block updated.
- `docs-wiki-index.md` — runtime detection topic + helper list + dep filter + runtime detection category now reference Tauri.
- `packages/core/README.md` — exports block and Runtime Detection sample use `isTauri` / `'tauri'`.
- `packages/core/src/hooks/HOOKS_CATALOG.md` — `useAppUpdate` purpose line references Tauri.
- `wiki/concepts/roadmap-tasks.md` — TD8 marked done (Tauri migration complete).

### Code/build cleanup (FDE-4 "Remove dead code, unused dependencies")
- `packages/core/src/utils/resetDockerWorkspace.ts` — JSDoc "no-op in browser or Electron" → "...browser or Tauri".
- `src/Shared/Testing/__mocks__/fde-core.mock.tsx` — stale mock `isElectron: () => false` replaced with `isTauri: () => false` to match the real public API.
- `docker/Dockerfile` — stage comments "no tests/electron" → "no tests/tauri-cli".
- `package.json` + `bun.lock` — removed unused devDependencies `electron` and `electron-builder` (confirmed unused by lint report `fixes.json` and a full-codebase grep; no script/config/CI references). `bun install` regenerated the lockfile (~450 lines pruned). Core typecheck + getRuntime/exports/settingsStore/userStore/useAppUpdate unit tests green.

### Remaining mentions (intentionally kept — not the Electron framework)
- Apache-2.0 `LICENSE` / `packages/core/LICENSE` — "electronic communication / mailing lists" (standard license text).
- `FcElectronics` icon references in `react-icons.mock.tsx`, `sectionRegistry.ts`, `settingsStore.ts` — FlatCircle "Electronics" icon (a chip glyph), unrelated to the Electron runtime.
- `fixes.json` — generated lint report containing historical "Unused devDependency: `electron`" messages; regenerates on next lint run.

## 2026-07-25 — Three.js R3F Migration — Wiki Overhaul

### Created
- [[cities-threejs-architecture]] — Full Three.js R3F architecture (replaces cities-deckgl-theatre)
- [[cities-threejs-rendering]] — Rendering + geometry systems (Three.js)
- [[cities-threejs-scanner]] — Scanner ShaderMaterial (Three.js)
- [[cities-processing-queue]] — Async singleton ProcessingQueue

### Updated
- [[cities-lighting-system]] — Full rewrite for Three.js/R3F
- [[3d-rendering]] — Redirect to cities-threejs-rendering
- [[cities-scanner-effect]] — Redirect to cities-threejs-scanner

### Archived
- [[cities-deckgl-theatre]] → `_archive/concepts/cities-deckgl-theatre.md`

## 2026-06-17

### Updated
- [[cities-lighting-system]] — Coordinate system audit documented (Y-up→Z-up conversion). Direction Convention section corrected with swap table. Shadow system section rewritten with PCSS architecture. New sections: Coordinate System (CRITICAL), Shadow System (ShadowMapEffect + PCSS). Key files updated with current line counts and new files (shadowModule.ts, ShadowMapEffect.ts, buildSceneGraphPipeline.ts).

### Code Changes (commit `d1bdbd9`)
- Fixed Y-up→Z-up conversion in 3 code locations:
  1. `sceneElementSchemas.ts:toDeckGlLights()` — DirectionalLight direction swap
  2. `buildSceneGraphPipeline.ts` — ShadowMapEffect lightDirection swap
  3. `DeckGLMap.tsx` — initial fallback direction
- Fixed contradictory JSDoc in SunCalculationService.ts, types.ts, sceneElementSchemas.ts
- Added test verifying conversion at noon (az=180°, el=75°)

## 2026-05-09

### Archival
- [[cities-theatre-editor]] — Archivado a `_archive/concepts/cities-theatre-editor.md`. Three.js + Theatre.js completamente removidos del codebase. Reemplazado por stub que redirige a [[cities-deckgl-theatre]].

### Updated
- [[cities-deckgl-theatre]] — Quitada nota de Scene3D/Three.js "legacy" (removido, no legacy). Eliminada tabla comparativa con Scene3D. Actualizada fuente de `MapCanvas3D` a `CitiesTheatre`. Limpiado tag `theatre`.
- [[cities-cga-architecture]] — `THREE.BufferGeometry` → `Deck.gl GeoJsonLayer extrusion`. `BuildingViewer (lazy 2D/3D)` → `Canvas 2D`. Eliminados `BuildingViewer3DInner`, `BuildingViewer2D`, `LoDManager`, `LoDStrategies`, hooks inexistentes (`useLoD`, `useCityData`, `useBuildingInteractions`). Layer structure actualizada con componentes reales.
- [[cities-react-architecture]] — `BuildingViewer` → `Building2D` (no más Three.js auto-detection). Eliminado Level 8 (Dynamic LoD with R3F). Dependency tree limpio (sin r3f/drei).
- [[wiki/index]] — theatre-editor marcado como [ARCHIVED]

### Package.json Cleanup
- `packages/cities/package.json` — Eliminados `@react-three/postprocessing` (dep), `@react-three/fiber` (peer), `@react-three/drei` (peer). `three` se mantiene como peerDep para types `Vector2`/`Color`.
- `useWSADCameraMovement.ts` — Archivo eliminado (único consumidor de @react-three/fiber, dead code).

### Archival (second pass)
- [[3d-rendering]] — Archivado a `_archive/concepts/3d-rendering.md`. Three.js MapCanvas3D completamente removido. Stub redirige a [[cities-deckgl-theatre]].
- [[TheatreEditor]] — Archivado a `_archive/concepts/TheatreEditor.md`. Theatre.js integration (476 líneas) completamente obsoleta.
- [[scenedebugger]] — Archivado a `_archive/entities/scenedebugger.md`. Scene Debugger de Three.js, parte del sistema removido.

### Updated
- [[idea]] — Actualizadas referencias de Three.js a Deck.gl + MapLibre GL.
- [[wiki/index]] — Añadidos [[worker]] y [[idea]] al catálogo. Marcados 3d-rendering, TheatreEditor, scenedebugger como archivados (no estaban en index).

### SVG Graphics
- `assets/cities-architecture.svg` — Reemplazado SVG (era Three.js/Scene3D/Theatre). Ahora muestra arquitectura Deck.gl + CitiesTheatre actual.
- `assets/cities-layout-3col.svg` — Reemplazado SVG (era Three.js/R3F). Ahora muestra layout CitiesTheatre como overlay Mantine sobre DeckGLMap.
- `assets/worker-architecture.svg` — Nueva SVG para worker.md (antes ASCII art).
- [[cities-deckgl-theatre]] — Añadida referencia a `cities-architecture.svg` en sección Arquitectura de Vistas.
- [[worker]] — Añadida referencia a `worker-architecture.svg` en Overview.

### Archival (third pass)
- [[cities-cga-architecture]] — Archivado a `_archive/concepts/cities-cga-architecture.md`. CGA Shape Grammar ya no se usa.
- [[Procedural_Modeling_of_Buildings.pdf]] — Eliminado (PDF del sistema CGA archivado).

### Orphan Assets Deleted
- `assets/scenedebugger-layout.svg` — Huérfano + obsoleto (SceneDebugger Three.js)
- `assets/theatre-editor-sync.svg` — Huérfano + obsoleto (Theatre.js sync)
- `assets/architecture-docker-unified.svg` — Huérfano
- `assets/architecture-filesystem-adapter.svg` — Huérfano
- `assets/docker-architecture-dockerfile.svg` — Huérfano
- `assets/menu-bar-pattern.svg` — Huérfano
- `assets/server-implementation.svg` — Huérfano
- `assets/wiki-renderer-structure.svg` — Huérfano

### Updated
- [[cities-deckgl-theatre]] — Related link cities-cga-architecture marcado como archivado.
- [[wiki/index]] — cities-cga-architecture marcado como [ARCHIVED].

## 2026-06-17

### Wiki Sync — Codebase Reality Audit

Batch update to align wiki with current codebase state (66 files changed, 3848 insertions in packages/cities since last update).

#### Archived
- [[cities-react-architecture]] — Archivado a `_archive/concepts/cities-react-architecture.md`. API CGA obsoleta (CityGenerator, Building2D, CityEventEmitter, AttributeRegistry, PREDEFINED_SCHEMAS ya no existen). Reemplazada por arquitectura hexagonal.

#### Created
- [[sun-study-app]] (`entities/apps/sun-study-app.md`) — Independent SunStudyApp: store, hooks, Mapbox setLights(), time controls
- [[ink-chat-app]] (`entities/apps/ink-chat-app.md`) — @fde-desktop/ink full hexagonal package: InkJsAdapter, StoryEngineService, inkStoryStore, useInkStory, InkChatApp
- [[cities-scanner-effect]] (`concepts/cities-scanner-effect.md`) — ScannerBuildingExtension (LayerExtension + GLSL), scanTimeRef, useScannerTime, dot grid + sweep algorithm, material neutralization requirements
- [[cities-building-filters]] (`concepts/cities-building-filters.md`) — buildingFieldRegistry auto-discovery, applyBuildingFilters engine, BuildingFilterControl Mapbox IControl, Draft/Commit numeric slider pattern

#### Updated (full rewrite)
- [[cities-deckgl-theatre]] (`concepts/cities-deckgl-theatre.md`) — Line counts actualizados (wc -l real). Añadidos: arquitectura hexagonal, CityInfoPanel, BuildingFilterControl, CssEffectsOverlay, DeckGlControls, DeckGLOverlay, GeocoderControl, SunStudyMap, 15+ hooks, citiesUIStore, SceneCoordinator, BuildingWindowService, DayNightCycleService. Renombres: TheatreHierarchy→SceneOutliner, TheatreProperties→SceneElementProperties. Nuevas secciones ✅/❌.
- [[cities-lighting-system]] (`concepts/cities-lighting-system.md`) — Expandido de 355→~450 líneas. Añadido: GLSL snippets de PCSS (blocker search, penumbra estimation, variable PCF), RGBA depth packing/unpacking, Poisson disk array, Scanner pipeline conflict section, Troubleshooting section con 8 escenarios, Shadow Map Settings parameter table, current limitations.

#### Updated (line counts)
- [[cities-lighting-system]] — Line counts corregidos a valores `wc -l` actuales

#### Schema
- [[SCHEMA]] — Añadidas apps (cities, sun-study, ink-chat) y tags (scanner, shadow, effect, filters, sunstudy, ink) a la taxonomía

#### Index
- [[wiki/index]] — Actualizado a 93 páginas. Añadidas: sun-study-app, ink-chat-app, cities-scanner-effect, cities-building-filters. Marcado cities-react-architecture como [ARCHIVED].

## 2026-05-07

### Added
- [[cities-deckgl-theatre]] — Nueva página: Deck.gl v9 + MapLibre GL + CitiesTheatre inspector 100% Mantine. Documenta la arquitectura actual (no legacy Three.js): layers, lighting, fog, store, comparison con Scene3D.

### Updated
- [[cities-theatre-editor]] — Añadido "(Three.js legacy)" en el título del index para diferenciarlo de la nueva página deck.gl
- [[wiki/index]] — Añadida cities-deckgl-theatre a la sección Cities Package

## 2026-04-29

### Added
- [[cities-theatre-editor]] — Theatre.js visual editor + Scene Inspector: architecture, groups, bidirectional sync, custom pane API, BBox/Wire toggles, store split (citiesStore vs sceneDebugStore), file map, testing notes

### Updated
- [[wiki/index]] — Added cities-theatre-editor to Cities Package section

## 2026-04-27

### Updated
- [[desktop-icon]] — Added implementation note: `position: absolute` is critical for `left`/`top` positioning
- [[window]] — Added implementation notes: react-rnd `dragHandleClassName` must be single class (CSS Modules composes breaks it), traffic lights 14px, titleBar sizing
- [[testing]] — Added Canvas API mock note for jsdom (createNoiseDataUrl)

### Bug Fixes Documented
- Desktop icons stacking at (0,0): caused by `position: relative` instead of `absolute` in CSS Modules
- Windows not draggable: `dragHandleClassName` received multiple classes from `composes`, react-rnd expects single class

## 2026-04-25

### Added
- [[skins]] — Skin system documentation (skins, WindowControlStyles, useSkin hooks)
- [[sounds]] — Audio feedback system (useSound, SoundSettings)
- [[welcome-app]] — Welcome App documentation (HeroSection, SkillsBar, TechTags)
- [[chat-app]] — Chat package documentation (ChatWindow, MessageItem, TypingIndicator)

### Updated
- [[settings-store]] — Added skin management (activeSkinId, windowControlStyle)
- [[wiki/index]] — Added new pages to catalog

## 2025-01-23

### Added
- Wiki initialized with 51 pages
- Schema and taxonomy defined
- All core entities documented

### Infrastructure
- Quartz 4 integration configured
- WikiApp component created
- Dark mode sync via postMessage

## 2025-01-20

### Architecture
- Hexagonal architecture documented
- App registration system explained
- State management patterns documented

## 2025-01-15

### Components
- Core apps documented (Files, Settings, Notepad, etc.)
- Store entities documented
- Infrastructure adapters documented
