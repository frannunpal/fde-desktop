# Wiki Schema

## Domain

This wiki documents **fde-desktop** — a web desktop environment with hexagonal architecture, React 19, TypeScript and TanStack.

## Project Structure

The project has a **dual nature**:
- **`packages/core/`** — `@fde-desktop/fde-core`: Reusable NPM package with components, apps, stores, hooks
- **`src/`** — Example application that consumes the package

## Conventions

- **File naming:** lowercase, hyphens, no spaces (e.g., `hexagonal-architecture.md`)
- **Required frontmatter:** all wiki files must start with YAML frontmatter
- **Wikilinks:** use `[[page-name]]` for internal links (minimum 2 per page)
- **Updates:** when editing a page, update the `updated` field
- **Indexing:** each new page must be added to `index.md`
- **Logging:** every action must be registered in `log.md`

## Frontmatter

```yaml
---
title: Page Title
created: YYYY-MM-DD
updated: YYYY-MM-DD
type: entity | concept | comparison | query
tags: [tag1, tag2]
sources: [raw/articles/source.md]
---
```

## Tag Taxonomy

### Architecture
- `architecture` — Architectural decisions
- `hexagonal` — Clean/Hexagonal Architecture
- `patterns` — Design patterns

### Core Entities
- `fde-desktop` — Root component
- `desktop` — Work area
- `window` — Windows
- `taskbar` — Taskbar
- `launcher` — App launcher
- `context-menu` — Context menus
- `desktop-icon` — Desktop icons
- `notification-center` — Notification tray (bell, unread badge, panel)
- `wallpaper` — Wallpaper modules (static image, gradient, live WebGL)
- `snapping` — Aero-snap window zones (thresholds, geometry)

### Core Apps
- `files-app` — File explorer
- `settings-app` — Configuration
- `notepad` — Text editor
- `image-viewer` — Image viewer
- `pdf-viewer` — PDF viewer
- `uploader` — Upload assistant
- `terminal` — Emulated terminal
- `codeserver` — Embedded VS Code
- `calendar` — Calendar
- `storybook` — Storybook viewer
- `menu-edit` — Launcher editor
- `device-info` — System info
- `cities` — Cities app (3D generation + inspector)
- `sun-study` — Sun study app (independent lighting sim)
- `ink-chat` — Ink narrative chat app

### Custom Apps
- `custom-apps` — Custom applications
- `welcome-app` — Personal portfolio
- `dos-emulator` — DOS emulator

### Stores
- `desktop-store` — Desktop state
- `settings-store` — User configuration
- `custom-app-store` — Dynamic apps
- `close-modal-store` — Close modal
- `temp-memory-store` — Temporary snapshots

### State Management
- `zustand` — State library
- `state-factory` — Store factories

### Hooks
- `app-hooks` — App management
- `window-hooks` — Window management
- `file-hooks` — File operations
- `drag-drop-hooks` — Drag & Drop
- `ui-hooks` — UI and state
- `device-hooks` — Device detection

### Infrastructure
- `indexeddb` — Local storage
- `docker-adapter` — Docker adapter
- `fde-api` — Public API
- `window-manager` — Window management
- `file-system` — File system

### Server
- `bun-server` — HTTP/WebSocket server
- `pty` — PTY terminal
- `hmr` — Hot Module Replacement
- `fs-watcher` — File watcher

### UI Components
- `mantine` — UI library
- `framer-motion` — Animations
- `react-rnd` — Drag and resize

### Integrations
- `pixi-vn` — Visual novel engine (optional)
- `inkjs` — Narrative engine (optional)
- `js-dos` — DOS emulator

### Docker
- `docker-dev` — Development with Docker
- `docker-prod` — Production with Docker
- `supervisord` — Process manager
- `gosu` — Permission management

### NPM Package
- `npm-publish` — Package publication
- `npm-usage` — Package usage

### Development
- `testing` — Tests
- `i18n` — Internationalization
- `runtime-flags` — Environment detection

### Meta
- `decision` — ADRs (Architecture Decision Records)
- `comparison` — Comparative analysis
- `roadmap` — Future plans

### Cities-Specific
- `scanner` — Scanner cyberpunk effect
- `shadow` — Shadow pipeline (ShadowMapEffect)
- `effect` — LayerExtensions and Effects
- `filters` — Building filter system
- `sunstudy` — SunStudyApp
- `ink` — Ink narrative engine package

**Rule:** Every tag must be in this taxonomy. If a new one is needed, add it here first.

## Creation Thresholds

- **Create page:** when an entity/concept appears in 2+ sources or is central in a source
- **Add to existing:** when a source mentions something already documented
- **Don't create:** for passing mentions or minor details
- **Split:** when a page exceeds ~200 lines

## Page Types

### Entity Pages (`entities/`)
Pages about notable entities (components, apps, stores). Include:
- Overview / what it is
- Props / API / state
- Relations with other entities ([[wikilinks]])
- Usage example
- Sources

### Concept Pages (`concepts/`)
Pages about concepts or themes. Include:
- Definition / explanation
- Current state
- Open questions
- Related concepts ([[wikilinks]])
- Code examples

### Comparison Pages (`comparisons/`)
Side-by-side analysis. Include:
- What is being compared and why
- Comparison dimensions (table preferred)
- Verdict or synthesis
- Sources

### Query Pages (`queries/`)
Valuable query results. Only for syntheses worth preserving.

## Update Policy

When new information contradicts existing content:
1. Verify data — new sources generally replace old ones
2. If genuinely contradictory, document both positions with data and sources
3. Mark in frontmatter: `contradictions: [page-name]`
4. Report for review in the next lint