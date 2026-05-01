---
title: Skins System
created: 2026-04-25
updated: 2026-04-30
type: concept
tags: [skins, theme, customization, appearance, window-controls]
sources:
  [
    packages/core/src/skins/,
    packages/core/src/components/Theme/,
    packages/core/src/components/Shared/WindowControlStyles.tsx,
  ]
---

# Skins System

![Skins Architecture](../../assets/skins-architecture.svg)

Appearance customization system for FDE Desktop with two independent axes: **color skins** and **window control styles**. Both are selected separately and can be combined freely.

## Overview

The system separates two concerns that were previously coupled:

| Axis                     | What it controls                                        | Stored in            |
| ------------------------ | ------------------------------------------------------- | -------------------- |
| **Color skin**           | Desktop, window, taskbar, accent colors + border radius | `activeSkinId`       |
| **Window control style** | Minimize / maximize / close buttons                     | `windowControlStyle` |

This means you can combine any color skin with any window control style (e.g. Dracula colors + Win93 buttons).

---

## Color Skins

### Available skins

| ID                | Name            | Mode  | Description                                               |
| ----------------- | --------------- | ----- | --------------------------------------------------------- |
| `default`         | Default         | dark  | Base FdeTheme colors, no overrides                        |
| `dracula`         | Dracula         | dark  | Purple palette — `#282a36` desktop, `#bd93f9` accent      |
| `nord`            | Nord            | dark  | Arctic blues — `#2e3440` desktop, `#88c0d0` accent        |
| `monokai`         | Monokai         | dark  | Editor classic — `#272822` desktop, `#f92672` accent      |
| `monokai-light`   | Monokai Light   | light | Light monokai variant                                     |
| `solarized-dark`  | Solarized Dark  | dark  | `#002b36` desktop, `#2aa198` accent                       |
| `solarized-light` | Solarized Light | light | `#fdf6e3` desktop, `#2aa198` accent                       |
| `breeze-dark`     | Breeze Dark     | dark  | KDE-inspired — `#1b1b1f` desktop, `#3daee9` accent        |
| `breeze-light`    | Breeze Light    | light | KDE-inspired light variant                                |
| `win93`           | Win93           | light | Win95 teal/silver — `#008080` desktop, `#000080` accent   |
| `win93-dark`      | Win93 Dark      | dark  | Win95 dark imagined — `#004040` desktop, `#4040a0` accent |
| `winxd`           | WinXD           | light | XP Luna — `#3a6e41` desktop, `#e67822` accent             |
| `winxd-dark`      | WinXD Dark      | dark  | XP Luna dark imagined — `#1a3a1e` desktop, `#c4591a` accent |

### Architecture

All skins live in a single file:

```
packages/core/src/skins/index.ts   # Registry, factory, all skin definitions
```

### Skin definition

```typescript
interface FdeSkin {
  id: string;
  name: string;
  mode: 'light' | 'dark';
  colors?: {
    desktop: string;
    taskbar: string;
    window: string;
    accent: string;
  };
  window?: Partial<WindowTheme>; // borderRadius, shadow
  taskbar?: Partial<TaskbarTheme>; // background
  cssVars?: Record<string, string>; // injected into :root
}
```

> Note: `windowControls` and `windowControlStyle` fields exist on `FdeSkin` but are **not used** by color skins. Window control styles are managed independently via `settingsStore.windowControlStyle`.

### createSkin factory

All skins use the internal `createSkin()` factory which auto-fills `window.shadow` based on mode and derives `taskbar.background` from `colors.taskbar`:

```typescript
const nordSkin = createSkin({
  id: 'nord',
  name: 'Nord',
  mode: 'dark',
  colors: {
    desktop: '#2e3440',
    taskbar: '#242933',
    window: '#3b4252',
    accent: '#88c0d0',
  },
  borderRadius: '12px',
  cssVars: {
    '--mantine-radius-sm': '8px',
    '--mantine-radius-md': '12px',
  },
});
```

### Registry & helpers

```typescript
export const SKINS_REGISTRY: Record<string, FdeSkin>

export const getAllSkins = (): FdeSkin[]
export const getSkinById = (id: string | null): FdeSkin | null
```

---

## Window Control Styles

Independent of color skins. Selected via `settingsStore.windowControlStyle`.

### Available styles

| ID        | Name    | Visual                                          |
| --------- | ------- | ----------------------------------------------- |
| `classic` | Classic | VSCode-style icons (−, □, ×)                    |
| `macos`   | macOS   | Traffic lights (🔴🟡🟢)                         |
| `win93`   | Win93   | Win95 square bevel buttons with monospace chars |
| `winxd`   | WinXD   | WinXP Luna gradient buttons (yellow/green/red)  |

### Architecture

```
packages/core/src/components/Shared/WindowControlStyles.tsx
```

```typescript
export const WINDOW_CONTROL_STYLES: Record<WindowControlStyle, WindowControlsOverride> = {
  classic: defaultWindowControls,
  macos: macosWindowControls,
  win93: win93WindowControls,
  winxd: winXDWindowControls,
};

export function getWindowControls(style: WindowControlStyle | undefined): WindowControlsOverride;
```

### WindowControlStyle type

```typescript
// packages/core/src/interfaces/IThemeProvider.ts
export type WindowControlStyle = 'classic' | 'macos' | 'win93' | 'winxd';
```

---

## Hooks

### useSkin

Returns the currently active color skin (or `null` for no skin):

```typescript
import { useSkin } from '@fde-desktop/fde-core';

function MyComponent() {
  const skin = useSkin();
  // skin.name → 'Dracula', skin.colors.accent → '#bd93f9'
}
```

### useWindowControls

Returns the render functions for the current window control style. Used by `Window.tsx` to render buttons:

```typescript
import { useWindowControls } from '@fde-desktop/fde-core';

function WindowHeader() {
  const controls = useWindowControls();
  // controls.close({ onClick: handleClose })
  // controls.minimize({ onClick: handleMinimize })
  // controls.maximize({ onClick: handleMaximize, isMaximized })
}
```

Resolution is a single step: `getWindowControls(settingsStore.windowControlStyle)`.

### useWindowControlStyle

Returns the active style name:

```typescript
import { useWindowControlStyle } from '@fde-desktop/fde-core';

function MyComponent() {
  const style = useWindowControlStyle();
  // 'classic' | 'macos' | 'win93' | 'winxd'
}
```

---

## Settings Store

```typescript
interface ISettingsState {
  activeSkinId: string | null;         // null = 'default' skin
  windowControlStyle: WindowControlStyle; // never null, defaults to 'classic'
}

// Actions
setActiveSkin(id: string | null): void
setWindowControlStyle(style: WindowControlStyle): void
```

Selecting a color skin syncs the theme mode (`light`/`dark`) but **does not reset** `windowControlStyle`. Both settings are fully independent.

### Auto-selection on control style change

Selecting a window control style automatically activates the canonical color skin for the current theme mode:

| Control style | Dark skin   | Light skin      |
| ------------- | ----------- | --------------- |
| `classic`     | `default`   | `monokai-light` |
| `macos`       | `default`   | `monokai-light` |
| `win93`       | `win93-dark` | `win93`        |
| `winxd`       | `winxd-dark` | `winxd`        |

This is implemented in `setWindowControlStyle` in `settingsStore.ts` via `CONTROL_STYLE_DEFAULT_SKINS`.

---

## Settings UI

Located in Settings > Skins (`SkinsSettings.tsx`):

1. **SegmentedControl** — selects `windowControlStyle` (Classic | macOS | Win93 | WinXD)
2. **SkinCard grid** — selects `activeSkinId`, 3-column grid with color preview

```
┌──────────┬──────────┬──────────┬──────────┐
│ Classic  │  macOS   │  Win93   │  WinXD   │
└──────────┴──────────┴──────────┴──────────┘

┌─────────┐ ┌─────────┐ ┌─────────┐
│ Default │ │ Dracula │ │  Nord   │
└─────────┘ └─────────┘ └─────────┘
┌─────────┐ ┌─────────┐ ┌─────────┐
│ Monokai │ │ Solar.D │ │ Solar.L │
└─────────┘ └─────────┘ └─────────┘
...
```

---

## Theme Provider Integration

`ThemeProvider` reads the active skin and merges colors with priority:

```
customThemeColors > theme colors > skin colors > base theme
```

CSS variables from `skin.cssVars` are injected into `:root` via `useEffect`.

---

## Testing

### Unit tests (Vitest)

- `packages/core/src/components/Shared/WindowControlStyles.test.tsx` — win93 and winXD control rendering + click handlers
- `packages/core/tests/skins/index.test.ts` — skin registry, getSkinById, getAllSkins
- `packages/core/tests/skins/skins.cssVars.test.ts` — CSS var contracts: `--color-title-bar-text`, `--color-surface-subtle`, border radius, mode consistency
- `packages/core/tests/Theme/useSkin.skin.test.tsx` — useSkin, useWindowControls, useWindowControlStyle hooks

### Playwright integration tests

Located in `tests/integration/skins-theme-sync.integration.spec.ts`. These tests verify skin application via live CSS vars on `document.documentElement.style` — no localStorage reads, no Settings persist complications.

Key patterns used:

```typescript
// Pre-load skin via localStorage before page load (bypasses Settings persist-pause)
await page.evaluate(([id, m, wcs]) => {
  localStorage.setItem('fde-desktop:settings', JSON.stringify({
    state: { activeSkinId: id, windowControlStyle: wcs, theme: { mode: m }, ... },
    version: 0,
  }));
}, [skinId, mode, windowControlStyle]);
await page.reload();

// Assert skin applied via inline CSS vars
const val = await page.evaluate(v =>
  document.documentElement.style.getPropertyValue(v).trim(), '--color-surface-subtle'
);
expect(val).toBe('#000080');
```

Coverage:
- Skin + theme mode synchronization (win93/winxd in light and dark mode)
- `setWindowControlStyle` → auto-selects canonical skin
- Classic control style → clears retro CSS var overrides
- Theme toggle keeps skin in sync (win93 dark↔light, winxd dark↔light)
- `--color-title-bar-text` applied per skin
- Skin CSS vars applied to DOM on startup (localStorage persistence)
- Skin + window control style independence

### Playwright visual tests

Located in `tests/visual/skins/retro-skins.visual.spec.ts`. All tests use `setupWithSkin()` to pre-load skin state via localStorage before page load, avoiding Settings UI complications.

```typescript
async function setupWithSkin(page, skinId, mode, windowControlStyle = 'classic') {
  // Write directly to localStorage, then reload
  // wallpaperModule: 'none' for stable backgrounds
  // stabilizePage(): disables animations + hides clock
}
```

Coverage:
- Title bar snapshot per skin (win93, win93-dark, winxd, winxd-dark) — `maxDiffPixelRatio: 0.1`
- Window control styles snapshot per style via titlebar — `maxDiffPixelRatio: 0.1`
- Full desktop snapshot per skin — `maxDiffPixelRatio: 0.4` (wallpaper/clock variance)
- Title bar text contrast verification: dark-bg skins → luminance > 100, light-bg skins → luminance < 155

---

## Related

- [[settings-app]] — Settings app with skin selector
- [[settings-store]] — Skin and control style preferences storage
- [[window]] — Window component that renders the control buttons
- [[hooks-overview]] — All available hooks
