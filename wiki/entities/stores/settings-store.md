---
title: Settings Store
created: 2025-01-23
updated: 2025-01-23
type: entity
tags: [settings-store, zustand, store]
sources: []
---

# Settings Store

User preferences and configuration state.

## State

```typescript
interface SettingsState {
  theme: {
    mode: 'light' | 'dark';
    colors: {
      taskbar: string;
      window: string;
    };
  };
  wallpaper: {
    url: string;
    fit: 'cover' | 'contain' | 'fill';
  };
  language: string;
  fonts: {
    size: number;
    family: string;
  };
  sounds: {
    enabled: boolean;
    volume: number;
  };
}
```

## Persistence

Settings are persisted to localStorage via Zustand persist middleware.

## Related

- [[settings-app]] — Settings UI
- [[i18n]] — Internationalization
