---
title: Documentation Index
created: 2026-04-24
updated: 2026-09-10
type: overview
tags: [index, documentation, overview]
sources: [raw/../docs/README.md]
---

# fde-desktop Documentation

This directory contains comprehensive documentation for the fde-desktop project.

## Project Structure

This project has a **dual nature**:

- **`packages/core/`** — `@fde-desktop/fde-core`: Reusable NPM package with UI components, core apps, stores, hooks, and infrastructure
- **`src/`** — Example application that demonstrates how to use the library (WelcomeApp, LinkedIn, GitHub, DOS Emulator)

## Architecture & Guides

| Document | Description |
| -------- | ----------- |
| [Architecture](../concepts/architecture.md) | Complete architecture overview: layers, components, data flow, state management |
| [Folder Structure](../concepts/folder-structure.md) | How the code is organized on disk (packages/core + src) |
| [Server API](../reference/server-api.md) | Server API reference (Docker mode) |
| [Hooks Reference](../reference/hooks.md) | Custom React hooks reference |
| [Internationalization](../concepts/i18n.md) | Internationalization setup and usage |
| [Runtime Flags](../concepts/runtime-flags.md) | Runtime detection flags (`__FDE_IN_DOCKER__`, `__IS_DEV__`) |
| [NPM Package](../guides/npm-package-integration.md) | Using `@fde-desktop/fde-core` package in your own projects |

## npm Package

The `@fde-desktop/fde-core` package exports:

| Category | What you get |
| -------- | ------------ |
| **Components** | FdeDesktop, Desktop, Window, Taskbar, Launcher, AppMenuBar, ContextMenu, and more |
| **Apps** | 11 built-in core apps (Files, Settings, Notepad, PDF, Image Viewer, Terminal, VS Code…) |
| **Stores** | Zustand stores: desktop state, settings, custom apps, temp memory |
| **Hooks** | 35+ hooks for opening apps, notifications, icons, file system, drag & drop, etc. |
| **Domain** | Entity factories: `createWindow`, `createDesktopIcon`, etc. |
| **Types** | Full TypeScript types for everything |
| **Utils** | UUID, formatBytes, runtime detection, MIME helpers, breadcrumbs… |
| **Constants** | Layout, theme colors, animation variants, font stacks… |
| **i18n** | Pre-configured react-i18next instance (en + es) |
| **Infra** | `IndexedDBFileSystem`, `DockerFileSystemAdapter`, `FdeApiAdapter` |

| Document | Description |
| -------- | ----------- |
| [NPM Overview](../overview/npm-package.md) | Package overview |
| [Getting Started](../guides/npm-getting-started.md) | Full tutorial: build a desktop app from zero |
| [API Reference](../reference/npm-api-reference.md) | Complete reference for all exported symbols |
| [Environment Variables](../reference/environment-variables.md) | All `.env` variables across the project |

## Example App

The `src/` directory contains an example application showing:

- **WelcomeApp**: Personal portfolio/profile app
- **LinkedinApp** / **GithubApp**: External link apps
- **DosEmulatorApp**: DOS game emulator using js-dos
- **AppRegistry**: How to register custom apps with `FdeDesktop`

## Docker & Deployment

| Document | Description |
| -------- | ----------- |
| [Docker Quickstart](../guides/docker-quickstart.md) | Quick start, profiles, environment variables |
| [Docker Architecture](../concepts/docker/docker-architecture.md) | Multi-stage builds, runtime detection, hybrid architecture |
| [Docker Development](../guides/docker-development.md) | Development workflow with Docker |
| [Docker Production](../guides/docker-production.md) | Production deployment (supervisord hybrid) |
| [Docker Apps Development](../concepts/docker/docker-apps-development.md) | Developing user apps in production |
| [Docker Troubleshooting](../concepts/docker/docker-troubleshooting.md) | Common Docker issues and solutions |
| [Docker Testing](../concepts/docker/docker-testing.md) | Docker integration testing guide |

## Testing

| Document | Description |
| -------- | ----------- |
| [Testing Guide](../concepts/testing.md) | Unit testing guide with Vitest and React Testing Library |

## App Development

| Document | Description |
| -------- | ----------- |
| [Custom Apps](../concepts/custom-apps.md) | How to create standalone apps that run inside fde-desktop |
| [How to Create an App](../concepts/how-to-create-app.md) | Step-by-step guide to create built-in apps |
| [Menu Bar & File Picker](../concepts/how-to-menubar-filepicker.md) | Adding menu bars and file pickers to apps |
| [Terminal App](../entities/apps/terminal.md) | Terminal app architecture (xterm.js + WebSocket PTY) |
| [DOS Games](../concepts/adding-games-dos-emulator.md) | Adding DOS games to the emulator |

## Quick Start

1. **Using the package**: Start with `npm install @fde-desktop/fde-core` and see [Getting Started](../guides/npm-getting-started.md)
2. **Understanding the architecture**: See [Architecture](../concepts/architecture.md)
3. **Running in Docker**: See [Docker Quickstart](../guides/docker-quickstart.md)
4. **Creating an app**: Follow [How to Create an App](../concepts/how-to-create-app.md)

## Key Concepts

### Hexagonal Architecture

The core library follows Ports & Adapters:

```
Domain (entities)
    ↓
Application (ports/interfaces)
    ↓
Infrastructure (adapters)
    ↓
Presentation (React components)
```

### Runtime Detection

The framework detects where it's running:

- **Browser**: Standard web browser (IndexedDB filesystem)
- **Docker**: Container environment (API filesystem)
- **Tauri**: Desktop app (Node.js filesystem)

### State Management

Multiple Zustand stores with persistence:

- `desktopStore`: Windows, icons, clipboard, pending file drops
- `settingsStore`: User preferences, theme, fonts, wallpaper modules
- `closeModalStore`: Close confirmation dialogs

### Internationalization

Supported languages:

- English (en) - default
- Spanish (es)

### Drag & Drop File System

Files can be dragged between the desktop, windows, and the file explorer. The system uses `@dnd-kit/core` with hooks for move/copy operations, MIME-based compatibility checking, and visual overlay feedback.

### Wallpaper Modules

Three wallpaper modes are supported: static images, gradient wallpapers with noise overlays, and **live WebGL shaders** (plasma, aurora, waves). The active mode is `wallpaperModule` in `settingsStore` (`'default' | 'gradient' | 'webgl'`). See [[wallpaper-system]].