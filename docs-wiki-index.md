# Indice de Documentacion para Migrar a Wiki

> Archivos analizados: 25 archivos markdown en docs/
> Archivos excluidos: architecture.md, folder-structure.md (ya analizados)

---

## Archivos en docs/ (raiz) - 11 archivos

### 1. README.md - Indice Principal
**Temas principales:** Estructura del proyecto dual (packages/core + src/), guias principales
**Secciones importantes:**
- Project Structure (dual nature)
- Architecture & Guides
- npm Package exports
- Example App (WelcomeApp, LinkedIn, GitHub, DOS Emulator)
- Docker & Deployment
- Testing
- App Development
- Quick Start
- Key Concepts (Hexagonal Architecture, Runtime Detection, State Management, i18n, Drag & Drop)

---

### 2. npm-package.md - Guia de Integracion NPM
**Temas principales:** Instalar y usar @fde-desktop/fde-core
**Secciones importantes:**
- Installation
- Quick Start (FdeDesktop basico)
- Core Apps vs Custom Apps
- Core Concepts (App Registry, Stores, Runtime Detection, File System)
- Creating a Custom App (Step by Step)
- UI Components
- Hooks (useOpenApp, useNotifications, etc.)
- Domain Entities (createWindow, createDesktopIcon)
- Constants
- i18n
- Utilities

---

### 3. hooks.md - Referencia de Hooks
**Temas principales:** 35+ hooks personalizados
**Secciones importantes:**
- useOpenApp - Abrir apps
- useClock - Reloj HH:MM
- useSystemTheme - Tema del sistema
- useNotifications - Sistema de notificaciones
- useFcIcon/useFiIcon/useVscIcon - Iconos dinamicos
- useContextMenu - Menus contextuales
- useDownload - Descargas con progreso
- useApplyFont - Fuentes Google
- useLanguageSync - Sincronizar idioma
- useAppName - Nombres traducidos
- useIsDirty - Estado dirty
- useDragDrop - Sistema drag & drop
- useFileOperations - Operaciones de archivo
- useWindowDropZone - Drop targets
- useResolvedUrl - URLs idb://
- useFolderName - Nombres de carpeta
- useTaskbarHeight - Altura taskbar
- useSearchFilter - Filtrado
- useCollapsible - Expandir/colapsar

---

### 4. runtime-flags.md - Banderas de Runtime
**Temas principales:** Deteccion de entorno (Docker, browser, Electron)
**Secciones importantes:**
- Available Flags (`__FDE_IN_DOCKER__`, `__IS_DEV__`)
- Helper Functions (getRuntime, isDocker, isBrowser, isElectron, isDev)
- Environment Detection
- Usage in Code (TypeScript/React, Service Worker)
- Flag Injection (index.html, entrypoint.sh)
- Related Environment Variables

---

### 5. server-api.md - API del Servidor Docker
**Temas principales:** REST y WebSocket para modo Docker
**Secciones importantes:**
- Architecture (supervisord, nginx, api-server, watcher)
- REST Endpoints:
  - File System (/api/fs/*) - read, write, delete, list, mkdir, stat, rename, copy, reset
  - Runtime Info (/api/runtime)
  - Shell Info (/api/shell)
  - HMR Broadcast (/api/hmr/broadcast)
- WebSocket Endpoints:
  - PTY (/api/pty) - Terminal shell
  - HMR (/api/hmr) - Hot module replacement
- Server Implementation
- Environment Variables
- Runtime Detection

---

### 6. terminal-app.md - App de Terminal
**Temas principales:** Emulador de terminal con xterm.js y WebSocket PTY
**Secciones importantes:**
- Overview (arquitectura Docker-only)
- Files (TerminalApp.tsx, XTermTerminal.tsx, TerminalMenuBar.tsx, etc.)
- Runtime Detection
- WebSocket Protocol (start, input, resize, kill / ready, started, exit, error)
- Connection Flow
- Shell Selection (/api/shell)
- Window-Scoped State (scrollback, shell)
- Menu Bar Actions (Copy, Paste, Clear, Reset, Reconnect, Exit)
- Retry Logic (exponential backoff)
- Status Bar
- API Reference (WindowContentProps, TerminalActions, XTermTerminalProps)
- i18n Keys

---

### 7. custom-apps.md - Apps Personalizadas Standalone
**Temas principales:** Apps React independientes con su propio bundle
**Secciones importantes:**
- Overview (arquitectura con React 18 propio)
- App Structure (manifest.json, package.json, vite.config.ts, main.tsx)
- manifest.json Fields
- Framework API (FranDesktopAPI interface)
- App Lifecycle (notifyReady, registerAppInstance)
- App ID Critical Rule (__APP_ID__)
- Container Waiting Pattern
- CSS Configuration (vite-plugin-css-injected-by-js)
- HMR (Hot Module Replacement)
- Creating a New App (template script, manual creation)
- Copying an Existing App

---

### 8. i18n.md - Internacionalizacion
**Temas principales:** react-i18next, idiomas (en, es)
**Secciones importantes:**
- Architecture (Configuration, Translation Files)
- Translation Files Organization (en/, es/)
- useTranslation Hook
- Language Detection (browser, localStorage, manual)
- Language Synchronization (useLanguageSync)
- Adding a New Language
- Translation Keys Convention
- Interpolation
- Testing with i18n (createI18nMock)
- UI Components (LanguageSettings, LanguageSelector)

---

### 9. how-to-create-an-app.md - Crear Apps
**Temas principales:** Guia paso a paso para crear apps integradas
**Secciones importantes:**
- Two Contexts (External project vs Monorepo)
- External Project (FdeDesktop, customApps prop)
- Monorepo Contributor (src/ example app)
- Step 1: Create the Component (WindowContentProps)
- Step 2: Register in AppRegistry
- Step 3: Tests
- How to Open Your App (useOpenApp)
- Things You Can Do in Your App
- How to Add a Menu Bar:
  - Pattern 1: MenuBarComponent (recomendado para estado reactivo)
  - Pattern 2: buildMenuBar (para menus estaticos)

---

### 10. how-to-add-menubar-and-file-picker-to-an-app.md - Menu Bars y File Pickers
**Temas principales:** FilePickerModal, AppMenuBar, notifyReady
**Secciones importantes:**
- What We're Building (menu bar + file picker modal)
- Two Menu Bar Patterns (comparacion)
- Pattern 1: buildMenuBar (Function-Based)
  - Step 1: WindowContentProps
  - Step 2: Extract Menu Bar Builder
  - Step 3: Register in AppRegistry
  - Step 4: notifyReady Usage
  - Step 5: Tests
  - Step 6: Storybook
- Pattern 2: MenuBarComponent (Zustand Store)
  - Why This Pattern (performance)
  - Files Structure
  - Step-by-Step Implementation

---

### 11. adding-games-to-dos-emulator.md - Juegos DOS
**Temas principales:** js-dos, bundles .jsdos
**Secciones importantes:**
- Overview (js-dos emulator)
- Adding a New Game:
  - Option A: Use js-dos Bundles
  - Option B: Create Your Own Bundle
  - Step 2: Add to public/Games/
  - Step 3: Register in fs-manifest.json
  - Step 4: File Handler (automatic)
  - Step 5: Desktop Icon (optional)
- How It Works (Bundle Loading Flow, autoLoad Property)
- Supported MIME Types
- Example: Adding SimCity 2000
- Troubleshooting

---

## Subdirectorio docs/docker/ - 8 archivos

### 12. docker/README.md - Guia Rapida Docker
**Temas principales:** Quick start dev/prod
**Secciones importantes:**
- Quick Start (dev y prod)
- Profiles (dev, prod, default)
- Services (Frontend, API)
- Environment Variables
- User Permissions (gosu, UID/GID)
- Documentation index
- Quick Reference commands

---

### 13. docker/architecture.md - Arquitectura Docker Completa
**Temas principales:** Multi-stage Dockerfile, supervisord, gosu, nginx
**Secciones importantes:**
- Unified Container Architecture
- Multi-Stage Dockerfile (deps, deps-minimal, development, builder, build, production)
- Dependency Filtering (excludes electron, playwright, testing)
- Privilege Management with gosu
- Entrypoint (entrypoint.sh)
- Supervisord Configuration (dev vs prod)
- Config Files Immutability
- Development Architecture (bind mounts, Vite HMR)
- Production Architecture (bundled server, static files)
- Runtime Detection
- REST API Endpoints
- Volumes (named volumes, bind mounts)
- Build Optimization (layer caching, .dockerignore)
- Debugging

---

### 14. docker/development.md - Workflow de Desarrollo
**Temas principales:** Hot reload, bind mounts, Vite HMR
**Secciones importantes:**
- Architecture (same as prod + Vite)
- Key Differences from Production
- Starting Development (first time, daily)
- Hot Reload (what triggers)
- Development Tools (shell access, debugging API, browser console)
- Testing (unit tests, Docker integration tests)
- Working with Apps
- Troubleshooting (container won't start, hot reload, permissions)
- Environment Variables
- Volumes
- Cleanup

---

### 15. docker/production.md - Deployment Productivo
**Temas principales:** Bundled server, gosu, non-root
**Secciones importantes:**
- Architecture (nginx + supervisord + bundled server)
- Key Differences from Development
- Non-Root User with gosu (why, how)
- Why Internal Port 8080
- Quick Start
- Endpoints (/, /storybook/, /dist-apps/, /api/*)
- Services (Nginx, API Server, Apps Watcher)
- Environment Variables
- User Permissions
- Volumes (workspace persistence)
- Health Checks
- Logs
- Scaling
- Updates
- Monitoring
- Security (gosu vs USER, no source code, HTTPS, rate limiting)
- Troubleshooting

---

### 16. docker/apps-development.md - Desarrollo de Apps en Docker
**Temas principales:** App lifecycle, HMR, manifest.json
**Secciones importantes:**
- Overview (Two Development Modes)
- Creating a New App (template script, structure)
- App Lifecycle (waitForContainer, notifyReady)
- Complete Entry Point Example
- Manifest Configuration (window dimensions, icons)
- Framework API (FdeAPI interface)
- CSS Configuration (vite-plugin-css-injected-by-js)
- HMR (How It Works, Limitations)
- TypeScript Types
- Developing Apps in Production
- File Watcher (chokidar)
- Troubleshooting

---

### 17. docker/publishing.md - Publicar en GHCR
**Temas principales:** ghcr.io, multi-arch builds, CI/CD
**Secciones importantes:**
- Prerequisites (PAT, Docker authentication)
- Publishing (bun run publish, interactive flow)
- Tag Conventions
- Manual Publishing
- OCI Labels
- Viewing Published Images
- Pulling Published Images
- Running with Docker Compose (docker-compose.ghcr.yml)
- Permissions (Private vs Public, Access Control)
- Multi-Architecture Publishing (amd64 + arm64, Mac ARM with Podman)
- CI/CD Integration (GitHub Actions)

---

### 18. docker/testing.md - Testing de Integracion Docker
**Temas principales:** E2E tests, verificacion de runtime
**Secciones importantes:**
- Prerequisites
- Phase 1: Build and Start Container
- Phase 2: Test Runtime Detection
- Phase 3: Test Filesystem API
- Phase 4: Test Persistence
- Phase 5: Test Browser Integration
- Phase 6: Test Hot Reload
- Phase 7: Verify All Tests Pass
- Phase 8: Full Integration Test Script
- Troubleshooting
- Test Summary Checklist
- Debug Commands

---

### 19. docker/troubleshooting.md - Solucion de Problemas Docker
**Temas principales:** Permisos, puertos, HMR, WebSocket
**Secciones importantes:**
- Quick Diagnostics
- Common Issues (15+ problemas):
  1. Permission Denied on Files
  2. bun install Hangs
  3. bun install Still Slow
  4. Shell Script Syntax Errors
  5. command not found: copy
  6. target "builder" not found
  7. WebSocket Connection Fails
  8. API Returns 404 in Production
  9. Hot Reload Not Working
  10. Container Exits Immediately
  11. Cannot Access Files from Container
  12. Container Out of Disk Space
  13. Named Volume Data Loss
  14. Node Modules Not Persisting
  15. Port Already in Use
- Testing Steps
- Verify Runtime Detection in Browser
- Test Hot Reload
- Debug Commands

---

## Subdirectorio docs/npm/ - 3 archivos

### 20. npm/README.md - Indice del Paquete NPM
**Temas principales:** Contenido del paquete @fde-desktop/fde-core
**Secciones importantes:**
- What's in the package (Components, Apps, Stores, Hooks, Domain, Types, Utils, Constants, i18n, Infra)
- Example App (WelcomeApp, LinkedIn, GitHub, DOS Emulator)
- Quick install
- Minimal Example

---

### 21. npm/getting-started.md - Tutorial Completo
**Temas principales:** Crear proyecto desde cero con el paquete
**Secciones importantes:**
- Prerequisites
- Quick Start (4 pasos)
- Adding Custom Apps (loader, lazy loading, menu bar)
- Opening Apps Programmatically
- Managing Desktop State (useDesktopStore)
- Settings and Themes (useSettingsStore)
- Notifications (useNotifications)
- Runtime Detection (getRuntime, isDocker, isBrowser)
- File System (fileSystem, IndexedDB)
- i18n (useSettingsStore para idioma)
- Complete Example

---

### 22. npm/api-reference.md - Referencia Completa de API
**Temas principales:** Todos los exports del paquete
**Secciones importantes:**
- Components:
  - Main: FdeDesktop, Desktop, DesktopIcon, Window
  - System UI: Taskbar, Launcher, LanguageSelector
  - Menu: AppMenuBar, ContextMenu
  - Theme: ThemeProvider
  - Context: FdeProvider, AppReadyProvider
  - Registry Helpers
  - Shared Components (AppIcon, FileIcon, FilePickerModal, etc.)
- Apps:
  - Constants: CORE_APPS, CORE_APP_IDS, EXTRA_APPS, APP_IDS
  - Individual App Entries
  - Lazy App Components
  - Menu Bar Components
- Stores:
  - useDesktopStore (state, window/icon/fs actions)
  - useSettingsStore (theme, wallpaper, language, fonts)
  - useCustomAppStore (dynamic apps in Docker)
  - useAppTempMemoryStore (dirty snapshots)
- Hooks: 50+ hooks documentados con firmas

---

## Subdirectorio docs/testing/ - 1 archivo

### 23. testing/testing.md - Guia de Testing
**Temas principales:** Vitest, React Testing Library, Playwright
**Secciones importantes:**
- Tools We Use (Vitest, RTL, Jest DOM, jsdom, Playwright)
- Test Commands
- Test File Structure
- Types of Tests:
  - Hook Tests
  - Component Tests
  - App Component Tests (with WindowContentProps)
  - Store Tests
- Testing Utilities:
  - resetDesktopStore
  - renderWithMantine
  - makeWindowEntity
  - Mocks (i18n, localStorage, react-rnd, framer-motion)
- IndexedDB in Tests (fake-indexeddb)
- Using createI18nMock
- E2E Test Helpers (launcherHelpers)
- Testing with i18n

---

## Subdirectorio docs/cities/ - 2 archivos (solo react-architecture.md relevante)

### 24. cities/react-architecture.md - Arquitectura React de @fde-desktop/cities
**Temas principales:** Integracion de la libreria cities en React
**Secciones importantes:**
- Niveles de uso (tabla comparativa)
- Nivel 1: Plug & play (registerCitiesApp)
- Nivel 2: Abrir con seed
- Nivel 3: Opciones de registro
- Nivel 4: Componentes sueltos (CityMap, BuildingViewer, BuildingTooltip)
- Nivel 5: Generacion directa (CityGenerator, AttributeRegistry)
- Nivel 6: Atributos personalizados
- Nivel 7: Eventos de generacion
- Nivel 8: LoD dinamico con camara 3D
- Patrones a evitar
- Arbol de dependencias

---

### 25. cities/architecture.md - NO LEIDO (excluido como architecture.md)

---

## Resumen de Contenido por Tema

### Temas Tecnicos Principales:
1. **Arquitectura del Sistema** - Dual nature (core + example app), hexagonal architecture
2. **NPM Package** - Como usar @fde-desktop/fde-core externamente
3. **Docker** - Desarrollo, produccion, troubleshooting
4. **Apps** - Crear apps, custom apps, menu bars
5. **Testing** - Vitest, React Testing Library, Playwright
6. **Internationalization** - react-i18next, en/es
7. **Runtime Detection** - Docker vs browser vs Electron
8. **Server API** - REST y WebSocket para Docker
9. **Hooks** - 35+ hooks personalizados
10. **State Management** - Zustand stores

### Guias How-To:
- Crear una app (how-to-create-an-app.md)
- Agregar menu bar y file picker (how-to-add-menubar-and-file-picker-to-an-app.md)
- Agregar juegos DOS (adding-games-to-dos-emulator.md)
- Crear app standalone en Docker (custom-apps.md)
- Usar el paquete npm (npm-package.md, getting-started.md)

### Referencias API:
- hooks.md - Todos los hooks
- npm/api-reference.md - Exports del paquete
- server-api.md - Endpoints Docker
- runtime-flags.md - Banderas de entorno