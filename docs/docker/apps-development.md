# Developing Apps in Docker

Guide for creating and developing user apps in fran-desktop.

## Overview

Apps in fran-desktop are standalone applications that run inside windows. Each app is compiled independently and can use any framework (React, Vue, Svelte, vanilla JS).

### Two Development Modes

| Mode            | Description                                                          |
| --------------- | -------------------------------------------------------------------- |
| **Development** | Apps in `apps/` are rebuilt automatically when files change          |
| **Production**  | Users can create apps in `workspace/` and they rebuild automatically |

## Creating a New App

### Using the Template

```bash
# Create from template
./docker/create-app.sh my-app "My App"

cd apps/my-app
bun install
bun run dev
```

### Template Structure

```
apps/example-app/
├── manifest.json         # App metadata
├── package.json          # Dependencies
├── vite.config.ts        # Build configuration
├── tsconfig.json         # TypeScript configuration
└── src/
    ├── main.ts           # Entry point
    ├── App.vue           # Main component
    ├── App.css           # Styles
    ├── index.css         # Global styles
    ├── vite-env.d.ts     # Vite types
    └── types/
        └── fran-api.d.ts  # Framework API types
```

## Manifest Configuration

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

| Field                  | Type    | Default  | Description        |
| ---------------------- | ------- | -------- | ------------------ |
| `id`                   | string  | required | Unique identifier  |
| `name`                 | string  | required | Display name       |
| `version`              | string  | "1.0.0"  | Semantic version   |
| `icon`                 | string  | "📦"     | Emoji icon         |
| `iconUrl`              | string  | -        | Path to icon image |
| `window.defaultWidth`  | number  | 800      | Initial width      |
| `window.defaultHeight` | number  | 600      | Initial height     |
| `window.canMaximize`   | boolean | true     | Allow maximize     |

## Framework API

The framework exposes `window.__FRAN_API__` at runtime:

```typescript
interface FranAPI {
  // Window management
  openApp: (appId: string, options?: { contentData?: unknown }) => void;
  closeWindow: (windowId?: string) => void;
  minimizeWindow: (windowId?: string) => void;
  maximizeWindow: (windowId?: string) => void;
  restoreWindow: (windowId?: string) => void;
  focusWindow: (windowId?: string) => void;

  // Notifications
  showNotification: (options: {
    title: string;
    message: string;
    type?: 'info' | 'success' | 'error' | 'warning';
    fcIcon?: string;
  }) => string;
  hideNotification: (notificationId: string) => void;

  // Events
  on: (event: string, callback: (data: unknown) => void) => () => void;
  off: (event: string, callback: (data: unknown) => void) => void;
}
```

### Usage in Apps

```typescript
// TypeScript - with type safety
const fran = window.__FRAN_API__;

// Open another app
fran?.openApp('files');

// Show notification
fran?.showNotification({
  title: 'My App',
  message: 'Operation completed',
  type: 'success',
});

// Close current window
fran?.closeWindow();
```

## Entry Point

Each app must have an entry point that waits for the container:

```typescript
// main.ts
import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

const APP_ID = 'my-app';
const CONTAINER_ID = `app-container-${APP_ID}`;

function init() {
  const container = document.getElementById(CONTAINER_ID);

  if (!container) {
    console.error(`[${APP_ID}] Container #${CONTAINER_ID} not found`);
    return;
  }

  createApp(App).mount(container);
  console.log(`[${APP_ID}] App initialized`);
}

// Wait for DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 50));
} else {
  setTimeout(init, 50);
}
```

## Framework Integration

### Notifications

```typescript
// Vue example
function showSuccess() {
  window.__FRAN_API__?.showNotification({
    title: 'Success',
    message: 'File saved successfully',
    type: 'success',
    fcIcon: 'FcApproval',
  });
}
```

### Opening Other Apps

```typescript
// Open files app
window.__FRAN_API__?.openApp('files');

// Open with data
window.__FRAN_API__?.openApp('notes', {
  contentData: { initialText: 'Hello' },
});
```

### Events

```typescript
// Listen to events
const unsubscribe = window.__FRAN_API__?.on('window-focused', data => {
  console.log('Window focused:', data);
});

// Unsubscribe
unsubscribe?.();
```

## Developing Apps in Production

When running in production mode:

1. Apps are stored in `./apps/` directory
2. Changes are detected automatically by the watcher
3. Apps are rebuilt when files change

### Workflow

```bash
# 1. Start production
docker compose up -d

# 2. Create new app
./docker/create-app.sh my-app "My App"

# 3. Develop (changes are auto-rebuilt)
cd apps/my-app
bun install
bun run dev

# 4. Check app in browser
# Open: http://localhost
# Look for "My App" in the launcher
```

### File Watcher

The apps watcher runs in production and monitors `./apps/`:

```bash
# Check watcher status
docker compose exec prod supervisorctl status watcher

# View watcher logs
docker compose exec prod cat /var/log/supervisor/watcher.out.log

# Manually rebuild all apps
docker compose exec prod bun run /app/docker/apps-builder.ts --clean
```

## Building Apps

### Manual Build

```bash
# Build all apps
bun run apps:build

# Watch for changes
bun run apps:watch

# Clean and rebuild
bun run apps:build --clean
```

### Build Output

Apps are compiled to `dist-apps/`:

```
dist-apps/
├── apps-manifest.json    # Registry of all apps
├── example-app/
│   ├── index.js          # Entry point
│   ├── manifest.json     # Metadata
│   ├── assets/           # Static assets
│   └── chunks/           # Lazy-loaded chunks
└── my-app/
    └── ...
```

## Example: Vue 3 App

See `apps/example-app/` for a complete Vue 3 + TypeScript example.

### Project Setup

```json
// package.json
{
  "name": "example-app",
  "version": "1.0.0",
  "dependencies": {
    "vue": "^3.4.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vue-tsc": "^2.0.0"
  }
}
```

### Vite Config

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: '../../dist-apps/example-app',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'index.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
});
```

### Vue Component

```vue
<!-- App.vue -->
<script setup lang="ts">
import { ref } from 'vue';

const count = ref(0);
const fran = window.__FRAN_API__;

function notify() {
  fran?.showNotification({
    title: 'Counter',
    message: `Count is ${count.value}`,
    type: 'info',
  });
}
</script>

<template>
  <div class="app">
    <h1>Counter: {{ count }}</h1>
    <button @click="count++">+</button>
    <button @click="count--">-</button>
    <button @click="notify">Notify</button>
  </div>
</template>
```

## Troubleshooting

### App Not Appearing

```bash
# Check manifest
cat apps/my-app/manifest.json

# Check build output
ls -la dist-apps/my-app/

# Rebuild apps
bun run apps:build --clean
```

### Container Not Found

```typescript
// Check if container exists
const container = document.getElementById('app-container-my-app');
if (!container) {
  // App not loaded yet, wait for it
  setTimeout(init, 100);
}
```

### Type Errors

Make sure `src/vite-env.d.ts` includes Vue declarations:

```typescript
/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}
```

## Next Steps

- [Example app](../../apps/example-app/)
- [Architecture overview](./architecture.md)
- [Troubleshooting](./troubleshooting.md)
