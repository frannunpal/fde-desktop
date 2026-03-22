# Dynamic Apps

## Overview

Dynamic apps are standalone applications that run inside fran-desktop windows. Each app is compiled independently with its own dependencies (React, Preact, Vue, etc.) and communicates with the framework through the `window.__FRAN_API__` interface.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    fran-desktop (Framework)                             │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  React 19 + Mantine + Zustand                                     │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────────────┐     │  │
│  │  │   Stores    │  │   Hooks     │  │  window.__FRAN_API__ │     │  │
│  │  │ desktopStore│  │ useOpenApp  │  │  (Public API)        │     │  │
│  │  │ settingsStore│  │ useTheme    │  │                      │     │  │
│  │  └─────────────┘  └─────────────┘  └──────────────────────┘     │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ window.__FRAN_API__
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    App Independiente (Contenedor DOM)                   │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  <div id="app-container-{appId}">                                │  │
│  │  ┌───────────────────────────────────────────────────────────┐    │  │
│  │  │  React 18 / Preact / Vue / Vanilla                        │    │  │
│  │  │    ↑                                                       │    │  │
│  │  │    │ Su propio renderer                                    │    │  │
│  │  │    │ Sus propias dependencias                              │    │  │
│  │  │    │ Acceso a __FRAN_API__ por window                      │    │  │
│  │  └───────────────────────────────────────────────────────────┘    │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

## App Structure

Each app must have this structure:

```
apps/
├── my-app/
│   ├── manifest.json       # Required: App metadata
│   ├── package.json        # Required: Dependencies
│   ├── vite.config.ts      # Optional: Build config (auto-generated if missing)
│   ├── tsconfig.json       # Optional: TypeScript config
│   └── src/
│       └── index.ts        # Required: Entry point
```

## manifest.json

```json
{
  "id": "my-app",
  "name": "My App",
  "version": "1.0.0",
  "description": "A standalone app for fran-desktop",
  "icon": "📦",
  "author": "Your Name",
  "window": {
    "defaultWidth": 800,
    "defaultHeight": 600,
    "minWidth": 400,
    "minHeight": 300,
    "canMaximize": true,
    "alwaysOnTop": false
  }
}
```

### Fields

| Field         | Type   | Required | Description                               |
| ------------- | ------ | -------- | ----------------------------------------- |
| `id`          | string | Yes      | Unique identifier for the app             |
| `name`        | string | Yes      | Display name shown in window title        |
| `version`     | string | No       | Semantic version (default: "1.0.0")       |
| `description` | string | No       | Brief description                         |
| `icon`        | string | No       | Emoji icon (default: "📦")                |
| `iconUrl`     | string | No       | Path to icon image relative to app folder |
| `author`      | string | No       | Author name                               |
| `window`      | object | No       | Window configuration                      |

### Window Configuration

| Field           | Type            | Default | Description                         |
| --------------- | --------------- | ------- | ----------------------------------- |
| `defaultWidth`  | number          | 800     | Initial window width                |
| `defaultHeight` | number          | 600     | Initial window height               |
| `minWidth`      | number \| false | 400     | Minimum width (false = no minimum)  |
| `minHeight`     | number \| false | 300     | Minimum height (false = no minimum) |
| `canMaximize`   | boolean         | true    | Allow maximize button               |
| `alwaysOnTop`   | boolean         | false   | Keep window always on top           |

## Framework API

The framework exposes a global API that apps can use:

```typescript
interface FranDesktopAPI {
  // Window management
  openApp(appId: string, options?: OpenAppOptions): void;
  closeWindow(windowId?: string): void;
  minimizeWindow(windowId?: string): void;
  maximizeWindow(windowId?: string): void;
  restoreWindow(windowId?: string): void;
  focusWindow(windowId?: string): void;

  // File system
  openFile(path: string, appId?: string): void;
  openFileDialog(options?: FileDialogOptions): Promise<string | null>;
  saveFile(content: string, options?: SaveDialogOptions): Promise<boolean>;
  saveFileDialog(options?: SaveDialogOptions): Promise<string | null>;

  // Theme
  getTheme(): Record<string, unknown>;
  setTheme(theme: Record<string, unknown>): void;

  // Notifications
  showNotification(options: NotificationOptions): string;
  hideNotification(notificationId: string): void;

  // State
  getWindows(): WindowEntity[];
  getActiveWindow(): WindowEntity | null;
  getWindowById(windowId: string): WindowEntity | null;

  // Events
  on<T extends FranEventType>(event: T, callback: (data: FranEventPayloads[T]) => void): () => void;
  off<T extends FranEventType>(event: T, callback: (data: FranEventPayloads[T]) => void): void;
}
```

### Usage in Apps

```typescript
// Get API reference
const fran = window.__FRAN_API__;

if (fran) {
  // Open another app
  fran.openApp('files');

  // Show notification
  fran.showNotification({
    title: 'My App',
    message: 'Operation completed!',
    type: 'success',
  });

  // Close current window
  fran.closeWindow();

  // Get all open windows
  const windows = fran.getWindows();
}
```

## Creating a New App

### Using the template script

```bash
./docker/create-app.sh my-game "My Game"
```

This creates a new app in `apps/my-game/` with:

- `manifest.json` - Pre-configured metadata
- `package.json` - Dependencies
- `vite.config.ts` - Build configuration
- `src/index.ts` - Example entry point

### Manual creation

1. Create the app folder:

```bash
mkdir -p apps/my-app/src
```

2. Create `manifest.json`:

```json
{
  "id": "my-app",
  "name": "My App",
  "version": "1.0.0",
  "icon": "📦",
  "window": {
    "defaultWidth": 800,
    "defaultHeight": 600
  }
}
```

3. Create `package.json`:

```json
{
  "name": "my-app",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {},
  "devDependencies": {
    "vite": "^5.0.0",
    "typescript": "^5.3.0"
  }
}
```

4. Create entry point (`src/index.ts`):

```typescript
const APP_ID = 'my-app';

function init() {
  const container = document.getElementById(`app-container-${APP_ID}`);
  if (!container) {
    console.error('Container not found');
    return;
  }

  container.innerHTML = '<h1>Hello World</h1>';
}

document.addEventListener('DOMContentLoaded', () => setTimeout(init, 100));
```

5. Install dependencies:

```bash
cd apps/my-app
npm install
```

## Building Apps

### Development

```bash
# Build all apps
./docker/apps-builder.sh

# Build and watch for changes
./docker/apps-builder.sh --watch

# Clean build
./docker/apps-builder.sh --clean
```

### With Docker

```bash
# Development with hot reload
docker-compose -f docker/docker-compose.yml up

# Production build
docker-compose -f docker/docker-compose.prod.yml up --build
```

## Example: Todo App

```typescript
// apps/todo-app/src/index.ts

const APP_ID = 'todo-app';

interface Todo {
  id: string;
  text: string;
  done: boolean;
}

function initApp() {
  const container = document.getElementById(`app-container-${APP_ID}`);
  if (!container) return;

  const fran = (window as any).__FRAN_API__;
  let todos: Todo[] = [];

  function render() {
    container.innerHTML = `
      <div style="padding: 20px; font-family: system-ui;">
        <h1>Todo App</h1>
        <input id="new-todo" type="text" placeholder="Add todo..." />
        <button id="add-btn">Add</button>
        <ul id="todo-list"></ul>
      </div>
    `;

    const list = document.getElementById('todo-list');
    todos.forEach(todo => {
      const li = document.createElement('li');
      li.innerHTML = `
        <input type="checkbox" ${todo.done ? 'checked' : ''} data-id="${todo.id}">
        <span style="${todo.done ? 'text-decoration: line-through' : ''}">${todo.text}</span>
        <button data-delete="${todo.id}">Delete</button>
      `;
      list?.appendChild(li);
    });

    // Event listeners
    document.getElementById('add-btn')?.addEventListener('click', () => {
      const input = document.getElementById('new-todo') as HTMLInputElement;
      if (input?.value) {
        todos.push({ id: crypto.randomUUID(), text: input.value, done: false });
        input.value = '';
        render();
      }
    });
  }

  render();
}

document.addEventListener('DOMContentLoaded', () => setTimeout(initApp, 100));
```

## Example: Using React/Preact

```bash
cd apps/my-react-app
npm install preact
```

```tsx
// apps/my-react-app/src/index.tsx
import { render, h } from 'preact';
import { useState } from 'preact/hooks';
import './style.css';

const APP_ID = 'my-react-app';

function App() {
  const [count, setCount] = useState(0);
  const fran = (window as any).__FRAN_API__;

  return (
    <div class="app-container">
      <h1>My React App</h1>
      <p>Count: {count}</p>
      <button onClick={() => setCount(c => c + 1)}>Increment</button>
      <button onClick={() => fran?.closeWindow()}>Close Window</button>
    </div>
  );
}

function init() {
  const container = document.getElementById(`app-container-${APP_ID}`);
  if (container) {
    render(<App />, container);
  }
}

document.addEventListener('DOMContentLoaded', () => setTimeout(init, 100));
```

## Events

Apps can listen to framework events:

```typescript
const fran = window.__FRAN_API__;

// Listen to window events
const unsubscribe = fran?.on('window-closed', data => {
  console.log('Window closed:', data.windowId);
});

// Later, unsubscribe
unsubscribe?.();
```

### Available Events

| Event                | Payload                 |
| -------------------- | ----------------------- |
| `window-opened`      | `{ windowId, content }` |
| `window-closed`      | `{ windowId }`          |
| `window-focused`     | `{ windowId }`          |
| `window-minimized`   | `{ windowId }`          |
| `window-maximized`   | `{ windowId }`          |
| `file-opened`        | `{ path, appId? }`      |
| `file-saved`         | `{ path, success }`     |
| `theme-changed`      | `{ theme }`             |
| `notification-shown` | `{ notificationId }`    |

## Loading Screen

When a dynamic app is being loaded, a loading screen with progress is shown:

```
┌────────────────────────────┐
│                            │
│      📦                    │
│                            │
│      My App                │
│                            │
│  ████████░░░░░░░░  45%     │
│                            │
│     Loading app...         │
│                            │
└────────────────────────────┘
```

The progress states are:

1. `idle` → `fetching` → `loading` → `ready`
2. On error: `idle` → `error` with error message

## Debugging

### Check app loading

```javascript
// Browser console
window.__FRAN_API__?.getWindows();
```

### View loaded apps

```typescript
import { getCachedManifest } from '@shared/Constants/dynamicApps';

console.log(getCachedManifest());
```

### Force reload

```typescript
import { clearManifestCache, fetchAppManifest } from '@shared/Constants/dynamicApps';

clearManifestCache();
await fetchAppManifest();
```

## Developing Apps in Docker

When running in production mode with Docker, users can develop their own apps dynamically.

### Docker Production Mode

In production mode, the container runs:

1. **Nginx** (port 80) - Serves static files
2. **API Server** (port 3001) - Backend services
3. **Apps Watcher** - Monitors `./apps/` for changes

### Creating Apps

```bash
# Use the Vue template
./docker/create-app.sh my-app "My App"

# Install dependencies
cd apps/my-app
bun install
bun run dev
```

See `apps/example-app/` for a complete Vue 3 + TypeScript example.

### File Watching

Changes to files in `./apps/` are automatically detected and rebuilt:

```bash
# Watcher logs
docker compose logs prod | grep watcher

# Manually rebuild
docker compose exec prod bun run /app/docker/apps-builder.ts --clean
```

### Types

Include the framework API types in your app:

```typescript
// src/types/fran-api.d.ts
declare global {
  interface Window {
    __FRAN_API__?:
      | {
          openApp: (appId: string) => void;
          closeWindow: () => void;
          showNotification: (options: {
            title: string;
            message: string;
            type?: 'info' | 'success' | 'error';
          }) => string;
          // ... more methods
        }
      | undefined;
  }
}

export {};
```

Access in your app:

```typescript
const fran = window.__FRAN_API__;
fran?.showNotification({ title: 'Hi', message: 'Hello' });
```

### More Information

See [docs/docker/apps-development.md](./docker/apps-development.md) for complete documentation on developing user apps in Docker.
