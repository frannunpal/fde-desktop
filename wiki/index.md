# Wiki Index

> Content catalog. Each listed page with one-line summary.
> Read first to find relevant pages.
> Last updated: 2026-07-19 | Total pages: 98

## Overview

- [[documentation-index]] — Complete documentation index with Quick Start and architecture guides
- [[npm-package]] — NPM package overview: @fde-desktop/fde-core exports

## Entities

### Core Components

- [[fde-desktop]] — Root component that orchestrates the entire desktop environment
- [[desktop]] — Work area with wallpaper and icon container
- [[window]] — Draggable/resizable window for apps
- [[taskbar]] — Taskbar with launcher, window buttons and language
- [[launcher]] — Application panel with search and organized sections
- [[app-menu-bar]] — Customizable menu bar for apps with menus, switches, sliders
- [[desktop-icon]] — Draggable desktop icon with double-click and context menu

### Apps

- [[files-app]] — File explorer with breadcrumbs and drag & drop
- [[settings-app]] — System configuration with dirty tracking and single window
- [[notepad]] — Rich text editor with TipTap and markdown
- [[image-viewer]] — Image viewer with zoom and fit-to-window
- [[pdf-viewer]] — PDF viewer via iframe
- [[uploader]] — Upload assistant with 4-step wizard and hash deduplication
- [[sun-study-app]] — Independent sun study app with Mapbox lighting simulation
- [[ink-chat-app]] — Ink narrative chat app with inkjs engine and persistence
- [[terminal]] — Terminal emulator with xterm.js and WebSocket PTY (Docker only)
- [[codeserver]] — Embedded VS Code via iframe (Docker only)
- [[storybook]] — External component viewer via iframe
- [[menu-edit]] — Launcher editor with drag & drop of apps in folders
- [[device-info]] — Device and runtime information panel
- [[calendar]] — Simple calendar with Mantine Dates
- [[welcome-app]] — Personal portfolio with skills, experience, and animations
- [[chat-app]] — Chat UI package with message list and typing indicators

### Stores

- [[desktop-store]] — Main state: windows, icons, filesystem, clipboard, notifications
- [[settings-store]] — User configuration: theme, wallpaper, fonts, language, sound
- [[custom-app-store]] — Custom apps state with HMR
- [[close-modal-store]] — Confirmation modal for closing with unsaved changes
- [[temp-memory-store]] — Temporary snapshots for dirty state

### Infrastructure

- [[indexeddb-filesystem]] — File system in IndexedDB (browser mode)
- [[docker-filesystem]] — File system via REST API (Docker mode)
- [[window-manager-adapter]] — Window management with z-index strategy
- [[fde-api-adapter]] — Public API window.**FDE_API** for custom apps

### Server

- [[bun-server]] — HTTP/WebSocket server with Bun
- [[pty-websocket]] — WebSocket for terminal PTY with bun-pty

## Concepts

### Architecture

- [[architecture]] — Complete architecture: layers, components, data flow, state management
- [[hexagonal-architecture]] — Hexagonal architecture: Domain → Infrastructure → Presentation
- [[wiki-system]] — Quartz wiki: build pipeline, CI integration, WikiApp iframe
- [[app-registration]] — Registration system at 3 levels: core, user, custom
- [[folder-structure]] — Project organization: packages/core + src hierarchy
- [[state-management]] — State with Zustand: stores, persist, snapshot pattern
- [[drag-and-drop]] — Complete drag & drop system with DragDropProvider
- [[runtime-detection]] — Runtime detection: browser/docker/tauri
- [[runtime-flags]] — Runtime flags: **FDE_IN_DOCKER**, **IS_DEV**
- [[skins]] — Skin system: themed appearances, window control styles, skin registry
- [[sounds]] — Audio feedback system for user interactions

### Hooks

- [[hooks-overview]] — 48 hooks in 11 categories with naming patterns
- [[app-management-hooks]] — useOpenApp, useAppName, useFdeAPI, useCustomAppHMR
- [[window-hooks]] — useCloseInterceptor, useWindowButtonRegistry, notifyReady
- [[drag-drop-hooks]] — useDraggableItem, useDroppableArea, useWindowDropZone
- [[file-hooks]] — useFileOperations, useFolderName, useResolvedUrl
- [[ui-hooks]] — useNotifications, useSystemTheme, useClock, useCollapsible

### Docker

- [[docker-overview]] — Overview: multi-stage Dockerfile, supervisord, gosu
- [[docker-architecture]] — Container architecture: layers, supervisord, nginx, gosu
- [[docker-development]] — Development with bind mounts, HMR, WebSocket PTY
- [[docker-production]] — Production: bundled server, nginx, non-root user, multi-arch (amd64 + arm64)
- [[docker-publishing]] — Publishing workflow: multi-arch builds, image variants
- [[docker-testing]] — Docker integration testing guide
- [[docker-troubleshooting]] — Common Docker issues and solutions
- [[docker-apps-development]] — Developing user apps with Docker and HMR

### NPM Package

- [[npm-overview]] — @fde-desktop/fde-core: dual packages/core + src/
- [[npm-installation]] — Installation and quick start with customApps and fileSystem
- [[npm-api-reference]] — API: Components, Apps, Domain, Helpers, Types

### App Development

- [[custom-apps]] — How to create standalone apps that run inside fde-desktop
- [[how-to-create-app]] — Step-by-step guide to create built-in apps
- [[how-to-menubar-filepicker]] — Adding menu bars and file pickers to apps
- [[adding-games-dos-emulator]] — Adding DOS games to the emulator
- [[i18n]] — Internationalization with react-i18next and multiple namespaces
- [[testing]] — Unit testing guide with Vitest and React Testing Library

### Cities Package

- [[cities-deckgl-theatre]] — Deck.gl v9 + MapLibre + CitiesTheatre inspector (actual architecture)
- [[cities-lighting-system]] — Lighting & Shadow system: PCSS, coordinate system, SunCalc, scene graph pipeline
- [[cities-scanner-effect]] — Scanner cyberpunk effect: dot grid + sweep GLSL shader
- [[cities-building-filters]] — Building filter system: auto-discoverable field registry, Mapbox IControl
- [[cities-cga-architecture]] — [ARCHIVED] CGA Shape Grammar (no longer used)
- [[cities-theatre-editor]] — [ARCHIVED] Theatre.js editor + Scene Inspector (Three.js legacy, removed)
- [[cities-react-architecture]] — [ARCHIVED] Old React integration API (replaced by hexagonal arch)
- [[worker]] — Web Worker + Comlink para generación procedural de ciudades
- [[idea]] — Cities: la premisa conceptual del proyecto

## Guides

- [[docker-development]] — Development workflow with Docker
- [[docker-production]] — Production deployment (supervisord hybrid)
- [[docker-quickstart]] — Quick start: profiles, environment variables
- [[tauri-deployment]] — Native desktop installers (macOS DMG, Windows MSI/NSIS, Linux deb/rpm/AppImage)
- [[cloud-deployment]] — Cloud quickstart: Fly.io, Railway, Vercel, and other container hosts
- [[npm-getting-started]] — Full tutorial: build a desktop app from zero
- [[npm-package-integration]] — Integration guide for npm package

## Reference

- [[hooks]] — Complete hooks reference with all documented hooks
- [[npm-api-reference]] — Complete API reference for @fde-desktop/fde-core
- [[server-api]] — Server API reference (Docker mode): REST and WebSocket endpoints
- [[environment-variables]] — All environment variables across the project

## Queries

<!-- Comparative analysis -->

## Preserved Results

<!-- Preserved query results -->
