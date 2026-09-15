---
title: Settings Store
created: 2025-01-23
updated: 2026-09-10
type: entity
tags: [settings-store, zustand, store, skins]
sources: [packages/core/src/stores/settingsStore.ts, packages/core/src/interfaces/ISettingsState.ts]
---

# Settings Store

User preferences and configuration state with persistence.

## State

```typescript
interface ISettingsState {
  // Theme
  theme: FdeTheme;
  themeSetManually: boolean;
  customThemeColors: CustomThemeColors | null;

  // Skins (two independent axes)
  activeSkinId: string | null; // null = 'default' color skin
  windowControlStyle: WindowControlStyle; // never null, defaults to 'classic'

  // Wallpaper
  wallpaper: string | null;
  wallpaperModule: string; // 'default' | 'gradient' | 'webgl'
  wallpaperHasNoise: boolean;
  wallpaperNoiseOpacity: number;

  // Live wallpaper (wallpaperModule === 'webgl')
  wallpaperShader: WallpaperShaderPreset; // 'plasma' | 'aurora' | 'waves'
  wallpaperShaderSpeed: number;
  wallpaperShaderIntensity: number;

  // Fonts
  font: string;
  fontSize: number;

  // Language
  language: SupportedLanguage; // 'en' | 'es'

  // Sounds
  sound: {
    enabled: boolean;
    notificationSound: string;
    customSoundUrl: string | null;
    volume: number;
  };

  // Animation
  animationDuration: number;
}
```

## Skin Management

### activeSkinId

Currently selected **color** skin ID. `null` means "default" (no color overrides):

```typescript
// Available color skin IDs
[
  'default',
  'dracula',
  'nord',
  'monokai',
  'monokai-light',
  'solarized-dark',
  'solarized-light',
  'breeze-dark',
  'breeze-light',
];

setActiveSkin('dracula'); // activates Dracula colors
setActiveSkin(null); // back to default
```

Setting a skin also syncs `theme.mode` to the skin's `mode` (`light`/`dark`).

### windowControlStyle

Active window button style. **Fully independent of `activeSkinId`** — any combination is valid:

```typescript
type WindowControlStyle = 'classic' | 'macos' | 'win93' | 'winxd';

setWindowControlStyle('win93'); // Win95 bevel buttons
setWindowControlStyle('classic'); // VSCode-style icons
```

| Value     | Description                            |
| --------- | -------------------------------------- |
| `classic` | VSCode-style icons (−, □, ×) — default |
| `macos`   | Traffic lights (🔴🟡🟢)                |
| `win93`   | Windows 95 square bevel buttons        |
| `winxd`   | Windows XP Luna gradient buttons       |

> **Priority rule (old, removed):** Previously `windowControlStyle` could be null and deferred to the skin's own style. This is no longer the case — the store value is always authoritative.

## Theme Integration

Settings are consumed by ThemeProvider:

```typescript
const skin = getSkinById(activeSkinId);
// merges: customThemeColors > theme > skin.colors > base theme
```

Window controls are resolved in `useWindowControls()`:

```typescript
// Single-step resolution — no skin fallback chain
return getWindowControls(settingsStore.windowControlStyle);
```

## Wallpaper

`wallpaperModule` selects one of three renderers (`'default'` static image,
`'gradient'`, `'webgl'` live shader). Static and gradient state is documented
above; the live module adds:

| Field | Default | Bounds |
| ----- | ------- | ------ |
| `wallpaperShader` | `plasma` | `plasma \| aurora \| waves` |
| `wallpaperShaderSpeed` | `1` | `0.1 – 3` (step `0.1`) |
| `wallpaperShaderIntensity` | `1` | `0.2 – 2` (step `0.05`) |

Defaults and bounds come from `constants/wallpaper.ts`
(`WALLPAPER_SHADER_*`). See [[wallpaper-system]] for the rendering pipeline.

## Persistence

Settings are persisted to localStorage via Zustand persist middleware:

```typescript
// Store key
const STORAGE_KEY = 'fde-desktop:settings';
```

Uses a "paused-aware" storage adapter to avoid flooding localStorage during rapid updates. Call `pauseSettingsPersist()` / `resumeSettingsPersist()` around bulk changes.

## Actions

```typescript
// Color skin
setActiveSkin: (id: string | null) => void;

// Window controls (independent of skin)
setWindowControlStyle: (style: WindowControlStyle) => void;

// Theme
setThemeMode: (mode: 'light' | 'dark') => void;
toggleTheme: () => void;
setThemeAutomatic: () => void;
setCustomThemeColors: (colors: CustomThemeColors | null) => void;

// Wallpaper
setWallpaper: (url: string | null) => void;
setWallpaperModule: (module: string) => void;
setWallpaperShader: (preset: WallpaperShaderPreset) => void;
setWallpaperShaderSpeed: (speed: number) => void;
setWallpaperShaderIntensity: (intensity: number) => void;

// Font
setFont: (font: string) => void;
setFontSize: (size: number) => void;

// Language
setLanguage: (lang: SupportedLanguage) => void;

// Sounds
setSoundEnabled: (enabled: boolean) => void;
setSoundVolume: (volume: number) => void;
setNotificationSound: (soundId: string) => void;

// Animation
setAnimationDuration: (duration: number) => void;
```

## Related

- [[settings-app]] — Settings UI
- [[skins]] — Color skins and window control styles
- [[sounds]] — Audio feedback
- [[wallpaper-system]] — Wallpaper modules and live shaders
- [[i18n]] — Internationalization
