---
title: Skins System
created: 2026-04-25
updated: 2026-04-25
type: concept
tags: [skins, theme, customization, appearance]
sources: [packages/core/src/skins/, packages/core/src/components/Theme/]
---

# Skins System

Themed appearance system for FDE Desktop with multiple predefined skins and window control styles.

## Overview

The Skins system allows users to customize the visual appearance of the desktop through predefined color schemes (skins) and window control styles (macOS traffic lights, default buttons).

## Available Skins

| Skin | Description |
|------|-------------|
| `default` | Base Mantine theme with no custom colors |
| `dracula` | Dark purple theme with accent color `#bd93f9` |
| `nord` | Arctic color palette with cool blues |
| `monokai` | Classic monokai color scheme |
| `monokai-light` | Light variant of monokai |
| `solarized-dark` | Solarized dark color scheme |
| `solarized-light` | Solarized light color scheme |
| `breeze-dark` | KDE Breeze dark variant |
| `breeze-light` | KDE Breeze light variant |

## Architecture

```
packages/core/src/skins/
├── index.ts              # Skin registry and getSkinById()
├── dracula.ts            # Dracula skin definition
├── nord.ts               # Nord skin definition
├── monokai.ts            # Monokai skin definition
├── monokai-light.ts      # Monokai light skin
├── solarized-dark.ts     # Solarized dark skin
├── solarized-light.ts    # Solarized light skin
├── breeze-dark.ts        # Breeze dark skin
└── breeze-light.ts       # Breeze light skin
```

## Skin Definition

Each skin exports an `FdeSkin` object:

```typescript
interface FdeSkin {
  id: string;
  name: string;
  colors?: MantineColors;
  primaryColor?: string;
  windowControlStyle?: 'default' | 'macos';
}
```

### Example: Dracula Skin

```typescript
export const draculaSkin: FdeSkin = {
  id: 'dracula',
  name: 'Dracula',
  colors: {
    // Custom Mantine colors
    dark: ['#282a36', '#44475a', ...],
    // ... more color overrides
  },
  primaryColor: 'violet',
  windowControlStyle: 'macos',
};
```

## Usage

### useSkin Hook

Returns the currently active skin:

```typescript
import { useSkin } from '@fde-desktop/fde-core';

function MyComponent() {
  const skin = useSkin();
  
  if (skin) {
    console.log(skin.name);    // 'Dracula'
    console.log(skin.id);      // 'dracula'
  }
}
```

### useWindowControls Hook

Returns window control configuration based on skin or user preference:

```typescript
import { useWindowControls } from '@fde-desktop/fde-core';

function WindowHeader() {
  const controls = useWindowControls();
  // Returns { close: ReactNode, minimize: ReactNode, maximize: ReactNode }
}
```

### useWindowControlStyle Hook

Returns the current window control style preference:

```typescript
import { useWindowControlStyle } from '@fde-desktop/fde-core';

function MyComponent() {
  const style = useWindowControlStyle();
  // 'default' | 'macos'
}
```

## Settings Integration

Skins are configured in Settings > Appearance:

```typescript
// packages/core/src/components/Apps/SettingsApp/sections/SkinsSettings.tsx
<SkinCard
  skin={skin}
  isActive={activeSkinId === skin.id}
  onClick={() => setActiveSkin(skin.id)}
/>
```

The user's preference is stored in `settingsStore`:

```typescript
interface ISettingsState {
  activeSkinId: string | null;
  windowControlStyle: 'default' | 'macos' | null;
}
```

## Window Control Styles

Two window control styles are available:

| Style | Description |
|-------|-------------|
| `default` | Standard buttons (X, □, −) |
| `macos` | macOS traffic lights (red, yellow, green) |

### Implementing Custom Controls

```typescript
// packages/core/src/components/Shared/WindowControlStyles.tsx
export const macosWindowControls: WindowControls = {
  close: () => <MacCloseIcon />,
  minimize: () => <MacMinimizeIcon />,
  maximize: () => <MacMaximizeIcon />,
};
```

## Theme Provider Integration

The `ThemeProvider` applies skin colors to Mantine theme:

```typescript
// packages/core/src/components/Theme/ThemeProvider.tsx
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const skin = useSkin();
  
  const theme = useMemo(() => {
    if (!skin) return defaultTheme;
    return createTheme({
      ...defaultTheme,
      colors: skin.colors,
      primaryColor: skin.primaryColor,
    });
  }, [skin]);
  
  return <MantineProvider theme={theme}>{children}</MantineProvider>;
}
```

## Testing

E2E tests are located in `e2e/`:

- `skin-change.e2e.spec.ts` — Basic skin change tests
- `skins-comprehensive.e2e.spec.ts` — Full skin system tests
- `skin-priority.e2e.spec.ts` — Skin priority tests
- `window-controls.visual.spec.ts` — Visual regression tests

## Related

- [[settings-app]] — Settings app with skin selector
- [[settings-store]] — Skin preferences storage
- [[hooks-overview]] — All available hooks