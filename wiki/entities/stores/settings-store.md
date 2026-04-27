---
title: Settings Store
created: 2025-01-23
updated: 2026-04-25
type: entity
tags: [settings-store, zustand, store, skins]
sources: []
---

# Settings Store

User preferences and configuration state with persistence.

## State

```typescript
interface ISettingsState {
  // Theme
  colorScheme: ColorSchemeValue;
  
  // Skins
  activeSkinId: string | null;
  windowControlStyle: 'default' | 'macos' | null;
  
  // Wallpaper
  wallpaper: string;
  wallpaperFit: 'cover' | 'contain' | 'fill';
  
  // Fonts
  fontSize: number;
  
  // Language
  language: string;
  
  // Sounds
  sounds: {
    enabled: boolean;
    volume: number;
  };
}
```

## Skin Management

### activeSkinId

Currently selected skin ID from the skin registry:

```typescript
// Available skins
const skinIds = ['default', 'dracula', 'nord', 'monokai', 'monokai-light', 
                 'solarized-dark', 'solarized-light', 'breeze-dark', 'breeze-light'];

// Set skin
setActiveSkinId('dracula');
```

### windowControlStyle

Override for window control buttons:

```typescript
// 'default' — Standard buttons
// 'macos' — macOS traffic lights
setWindowControlStyle('macos');
```

Priority: `windowControlStyle` setting > skin's `windowControlStyle` > 'default'

## Theme Integration

Settings are consumed by ThemeProvider:

```typescript
const { colorScheme, activeSkinId } = useSettingsStore();
const skin = activeSkinId ? getSkinById(activeSkinId) : null;
```

## Persistence

Settings are persisted to localStorage via Zustand persist middleware:

```typescript
// Store key
const STORAGE_KEY = 'fde-settings';

// Persist middleware
persist(store, {
  name: STORAGE_KEY,
  partialize: (state) => ({
    colorScheme: state.colorScheme,
    activeSkinId: state.activeSkinId,
    windowControlStyle: state.windowControlStyle,
    // ... other persistable fields
  }),
});
```

## Actions

```typescript
// Set active skin
setActiveSkinId: (skinId: string | null) => void;

// Set window control style
setWindowControlStyle: (style: 'default' | 'macos' | null) => void;

// Set color scheme
setColorScheme: (scheme: ColorSchemeValue) => void;

// Set wallpaper
setWallpaper: (url: string) => void;

// Set language
setLanguage: (lang: string) => void;

// Toggle sounds
toggleSounds: () => void;
```

## Testing

Unit tests located at `packages/core/src/stores/settingsStore.test.ts`:

- Get/set activeSkinId
- Get/set windowControlStyle
- Skin fallback behavior
- Persistence behavior

## Related

- [[settings-app]] — Settings UI
- [[skins]] — Skin system
- [[sounds]] — Audio feedback
- [[i18n]] — Internationalization
