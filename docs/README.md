# fran-desktop Documentation

This directory contains comprehensive documentation for the fran-desktop project.

## Architecture & Guides

| Document                                     | Description                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [architecture.md](./architecture.md)         | Complete architecture overview: layers, components, data flow, state management, recent changes |
| [folder-structure.md](./folder-structure.md) | How the code is organized on disk                                                               |
| [hooks.md](./hooks.md)                       | Custom React hooks reference                                                                    |
| [testing.md](./testing.md)                   | Testing strategy and guidelines                                                                 |
| [i18n.md](./i18n.md)                         | Internationalization setup and usage                                                            |

## Docker & Deployment

| Document                                                 | Description                                                                                                 |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [docker-deep-dive.md](./docker-deep-dive.md)             | Complete Docker architecture: multi-stage builds, runtime detection, dual-server setup, filesystem adapters |
| [docker-troubleshooting.md](./docker-troubleshooting.md) | Common Docker issues and solutions                                                                          |
| [testing_docker.md](./testing_docker.md)                 | Step-by-step testing guide for Docker functionality                                                         |

## App Development

| Document                                                                                             | Description                                                |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [dynamic-apps.md](./dynamic-apps.md)                                                                 | How to create standalone apps that run inside fran-desktop |
| [how-to-create-an-app.md](./how-to-create-an-app.md)                                                 | Step-by-step guide to create built-in apps                 |
| [how-to-add-menubar-and-file-picker-to-an-app.md](./how-to-add-menubar-and-file-picker-to-an-app.md) | Adding menu bars and file pickers to apps                  |
| [adding-games-to-dos-emulator.md](./adding-games-to-dos-emulator.md)                                 | Adding DOS games to the emulator                           |

## Quick Start

1. **Understanding the architecture**: Start with [architecture.md](./architecture.md)
2. **Running in Docker**: See [docker-deep-dive.md](./docker-deep-dive.md)
3. **Creating an app**: Follow [how-to-create-an-app.md](./how-to-create-an-app.md)
4. **Adding dynamic apps**: Read [dynamic-apps.md](./dynamic-apps.md)

## Key Concepts

### Hexagonal Architecture

The project follows the Ports & Adapters pattern:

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
- **Electron**: Desktop app (Node.js filesystem)

### State Management

Multiple Zustand stores with persistence:

- `desktopStore`: Windows, icons, clipboard
- `settingsStore`: User preferences, theme, fonts
- `closeModalStore`: Close confirmation dialogs

### Internationalization

Supported languages:

- English (en) - default
- Spanish (es)

See [i18n.md](./i18n.md) for translation guidelines.
