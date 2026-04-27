---
title: Sounds System
created: 2026-04-25
updated: 2026-04-25
type: concept
tags: [sounds, audio, feedback, settings]
sources: [packages/core/src/hooks/useSound.ts, packages/core/src/components/Apps/SettingsApp/sections/SoundSettings.tsx]
---

# Sounds System

Audio feedback system for FDE Desktop interactions and events.

## Overview

The sounds system provides audio feedback for user actions like clicks, notifications, and window interactions. It's integrated with the Settings app for user control.

## useSound Hook

Hook for playing system sounds:

```typescript
import { useSound } from '@fde-desktop/fde-core';

function MyComponent() {
  const { play, enabled } = useSound();
  
  const handleClick = () => {
    play('click');
    // ... other logic
  };
  
  return (
    <button onClick={handleClick} disabled={!enabled}>
      Click me
    </button>
  );
}
```

## Available Sounds

| Sound ID | Description |
|----------|-------------|
| `click` | Button click feedback |
| `open` | Window open sound |
| `close` | Window close sound |
| `minimize` | Window minimize |
| `maximize` | Window maximize |
| `notification` | Notification alert |
| `error` | Error sound |

## Sound Settings

Located in Settings > Sounds:

```typescript
// packages/core/src/components/Apps/SettingsApp/sections/SoundSettings.tsx
export function SoundSettings() {
  const { enabled, toggle } = useSoundSettings();
  
  return (
    <Switch
      checked={enabled}
      onChange={toggle}
      label="Enable sounds"
    />
  );
}
```

## Storage

Sound preferences are stored in `settingsStore`:

```typescript
interface ISettingsState {
  // ... other settings
  sounds: {
    enabled: boolean;
    volume: number;
  };
}
```

## Architecture

```
packages/core/src/
├── hooks/
│   └── useSound.ts          # Sound playback hook
├── components/
│   └── Apps/SettingsApp/
│       └── sections/
│           └── SoundSettings.tsx  # Settings UI
└── assets/
    └── sounds/
        ├── click.mp3
        ├── open.mp3
        ├── close.mp3
        └── ...
```

## Implementation Details

Sounds are played using the Web Audio API:

```typescript
// useSound.ts
export function useSound() {
  const settings = useSettingsStore(state => state.sounds);
  
  const play = useCallback((soundId: string) => {
    if (!settings.enabled) return;
    
    const audio = new Audio(`/sounds/${soundId}.mp3`);
    audio.volume = settings.volume;
    audio.play().catch(() => {
      // silently fail if audio can't play
    });
  }, [settings]);
  
  return { play, enabled: settings.enabled };
}
```

## Adding Custom Sounds

To add a new sound:

1. Add the audio file to `public/sounds/`
2. Register it in the sound registry
3. Update the type definitions

## Related

- [[settings-app]] — Settings application
- [[settings-store]] — Settings state management