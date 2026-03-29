# Dynamic Apps

## Overview

Dynamic apps are standalone applications that run inside fran-desktop windows. Each app is compiled independently with its own dependencies (React, Preact, Vue, etc.) and communicates with the framework through the `window.__FRAN_API__` interface.

Dynamic apps are loaded at runtime from the `apps/` directory and can be added or modified without rebuilding the entire framework.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    fran-desktop (Framework)                             │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  React 19 + Mantine + Zustand                                     │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────────────┐     │  │
│  │  │   Stores    │  │   Hooks     │  │  window.__FRAN_API__ │     │  │
│  │  │ desktopStore│  │ useOpenApp  │  │  (Public API)        │     │  │
│  │  │dynamicAppStore│  │ useTheme    │  │                      │     │  │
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
│       └── main.ts        # Required: Entry point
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

  // Dynamic app lifecycle
  appReady(appId: string): void;
  registerAppInstance(appId: string, instance: unknown): void;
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

## App Lifecycle

Dynamic apps must notify the framework when they're ready. This ensures proper loading state management and prevents the app from being displayed before initialization is complete.

### Ready Notification

When your app is mounted and ready to display, call:

```typescript
window.__FRAN_API__?.registerAppInstance?.('my-app', appInstance);
```

### Container Waiting Pattern

Your app must wait for the container element before mounting. The container ID follows the pattern `app-container-{appId}`:

```typescript
const APP_ID = 'my-app';

function waitForContainer(): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const CONTAINER_ID = `app-container-${APP_ID}`;
    const READY_TIMEOUT = 10000;

    const check = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (container) {
        resolve(container);
        return;
      }
      if (Date.now() - startTime >= READY_TIMEOUT) {
        reject(new Error(`Container not found after ${READY_TIMEOUT}ms`));
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}
```

### Complete Vue 3 Example

```typescript
// apps/my-app/src/main.ts
import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

const APP_ID = 'my-app';

function waitForContainer(): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const CONTAINER_ID = `app-container-${APP_ID}`;
    const READY_TIMEOUT = 10000;

    const check = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (container) {
        resolve(container);
        return;
      }
      if (Date.now() - startTime >= READY_TIMEOUT) {
        reject(new Error(`Container not found after ${READY_TIMEOUT}ms`));
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}

function init() {
  waitForContainer()
    .then(container => {
      // Clean up previous instance (for HMR)
      const fran = (window as any).__FRAN_API__;
      const prevState = fran?.getAppState?.(APP_ID);

      if (prevState?.instance && typeof prevState.instance.unmount === 'function') {
        try {
          prevState.instance.unmount();
          container.innerHTML = '';
        } catch (e) {
          console.warn('[my-app] Error unmounting previous instance:', e);
        }
      }

      // Create and mount new instance
      const instance = createApp(App);
      instance.mount(container);

      // Notify framework that app is ready
      fran?.registerAppInstance?.(APP_ID, instance);
      console.log('[my-app] Vue app initialized and registered');
    })
    .catch(err => {
      console.error('[my-app] Failed to initialize:', err);
    });
}

init();
```

### Ready Timeout

If `registerAppInstance` is not called within 10 seconds, the framework will:

1. Log a warning to the console
2. Show a notification to the user
3. If the app instance was registered (the app mounted but didn't call `registerAppInstance`), display the app anyway
4. If no instance is mounted, show an error screen with a descriptive message instead of a blank window

## CSS Configuration

Dynamic apps must bundle CSS inside JavaScript to ensure styles load correctly. The `vite-plugin-css-injected-by-js` plugin handles this automatically.

### For Apps with Custom Vite Config

1. Install the plugin:

```bash
cd apps/my-app
bun add -D vite-plugin-css-injected-by-js
```

2. Add to your `vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import cssInjectedByJsPlugin from 'vite-plugin-css-injected-by-js';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    vue(),
    // @ts-expect-error - Vite version compatibility
    cssInjectedByJsPlugin(),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/main.ts'),
      name: 'MyApp',
      formats: ['es'],
      fileName: 'index',
    },
    outDir: '../../dist-apps/my-app',
  },
});
```

### For Apps Without Vite Config

The `docker/apps-builder.ts` automatically generates a config with the CSS plugin included. No additional setup required.

### How It Works

Without the plugin, Vite generates separate CSS files:

```
dist-apps/my-app/
├── index.js     (JavaScript)
├── style.css    (CSS - won't load automatically)
└── manifest.json
```

With the plugin, CSS is injected inline:

```
dist-apps/my-app/
├── index.js     (JavaScript + CSS inline)
└── manifest.json
```

This ensures the framework loads styles when loading the app.

## Hot Module Replacement (HMR)

When running in Docker with `--watch` mode, dynamic apps support hot reloading.

### How HMR Works

1. The `apps-builder.ts` monitors `apps/` for file changes
2. When a change is detected, Vite rebuilds the app
3. A WebSocket notification is sent to all connected clients
4. The framework unmounts the old instance and loads the new one

### HMR Requirements

- Only works in Docker mode (`window.__IN_DOCKER__ === true`)
- Apps must implement `registerAppInstance` for clean unmounting
- Apps should clean up previous instances before mounting

### Clean Unmounting for HMR

```typescript
function init() {
  waitForContainer().then(container => {
    const fran = (window as any).__FRAN_API__;

    // Clean up previous instance if exists (HMR)
    const prevState = fran?.getAppState?.(APP_ID);
    if (prevState?.instance && typeof prevState.instance.unmount === 'function') {
      try {
        prevState.instance.unmount();
        container.innerHTML = '';
      } catch (e) {
        console.warn('[my-app] Error unmounting previous:', e);
      }
    }

    // Mount new instance
    const instance = createApp(App);
    instance.mount(container);

    // Register for HMR cleanup
    fran?.registerAppInstance?.(APP_ID, instance);
  });
}
```

## Creating a New App

### Using the Template Script

```bash
./docker/create-app.sh my-game "My Game"
```

This creates a new app in `apps/my-game/` with:

- `manifest.json` - Pre-configured metadata
- `package.json` - Dependencies
- `vite.config.ts` - Build configuration with CSS injection
- `src/main.ts` - Entry point with lifecycle setup
- `src/App.vue` - Example Vue component

### Manual Creation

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
  "dependencies": {
    "vue": "^3.4.0"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "typescript": "^5.3.0",
    "vite-plugin-css-injected-by-js": "^4.0.0"
  }
}
```

4. Create entry point (`src/main.ts`):

```typescript
import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

const APP_ID = 'my-app';

function waitForContainer(): Promise<HTMLElement> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const CONTAINER_ID = `app-container-${APP_ID}`;

    const check = () => {
      const container = document.getElementById(CONTAINER_ID);
      if (container) {
        resolve(container);
        return;
      }
      if (Date.now() - startTime >= 10000) {
        reject(new Error('Container not found'));
        return;
      }
      setTimeout(check, 100);
    };
    check();
  });
}

function init() {
  waitForContainer().then(container => {
    const instance = createApp(App);
    instance.mount(container);
    window.__FRAN_API__?.registerAppInstance?.(APP_ID, instance);
  });
}

init();
```

5. Install dependencies:

```bash
cd apps/my-app
bun install
```

## Building Apps

### Development

```bash
# Build all apps once
./docker/apps-builder.ts

# Build and watch for changes
./docker/apps-builder.ts --watch

# Clean build
./docker/apps-builder.ts --clean
```

### With Docker

```bash
# Development with hot reload
docker compose up dev

# Production build
docker compose up prod --build
```

## TypeScript Types

Include the framework API types in your app:

```typescript
// src/types/fran-api.d.ts
declare global {
  interface Window {
    __FRAN_API__?: {
      openApp: (appId: string, options?: { contentData?: unknown }) => void;
      closeWindow: (windowId?: string) => void;
      minimizeWindow: (windowId?: string) => void;
      maximizeWindow: (windowId?: string) => void;
      restoreWindow: (windowId?: string) => void;
      focusWindow: (windowId?: string) => void;
      showNotification: (options: {
        title: string;
        message: string;
        type?: 'info' | 'success' | 'error';
        fcIcon?: string;
      }) => string;
      hideNotification: (notificationId: string) => void;
      getWindows: () => unknown[];
      getActiveWindow: () => unknown | null;
      on: (event: string, callback: (data: unknown) => void) => () => void;
      off: (event: string, callback: (data: unknown) => void) => void;
      appReady: (appId: string) => void;
      registerAppInstance: (appId: string, instance: unknown) => void;
    };
  }
}

export {};
```

## Debugging

### Check app loading

```javascript
// Browser console
window.__FRAN_API__?.getWindows();
```

### Check loaded apps manifest

```typescript
import { fetchAppManifest } from '@shared/Constants/dynamicApps';

const manifest = await fetchAppManifest();
console.log(manifest);
```

### Force reload apps cache

```typescript
import { clearManifestCache, fetchAppManifest } from '@shared/Constants/dynamicApps';

clearManifestCache();
await fetchAppManifest();
```

### Check app instance state

```typescript
// In browser console
import { useDynamicAppStore } from './src/Presentation/Store/dynamicAppStore';
console.log(useDynamicAppStore.getState());
```

## Example: Complete Vue 3 App

See `apps/example-app/` for a complete working example:

- **manifest.json** - App configuration
- **vite.config.ts** - Build config with CSS injection
- **src/main.ts** - Lifecycle setup with container waiting and HMR support
- **src/App.vue** - Main component using `__FRAN_API__`
- **src/types/fran-api.d.ts** - TypeScript declarations

## More Information

- See [docs/docker/apps-development.md](./docker/apps-development.md) for complete Docker development workflow
- See [docs/how-to-create-an-app.md](./how-to-create-an-app.md) for creating built-in apps
