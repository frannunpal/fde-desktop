# Context Menu — Desktop

The desktop context menu (right-click on the desktop background) provides quick
access to apps and actions.

## Props

| Prop | Type | Description |
|------|------|-------------|
| `opened` | `boolean` | Whether the menu is visible |
| `position` | `{ x: number; y: number }` | Screen coordinates |
| `onClose` | `() => void` | Called when the menu closes |
| `onOpenApp` | `(appId: string, contentData?: Record<string, unknown>) => void` | Called when an app is selected |
| `onToggleTheme` | `() => void` | Called when "Toggle Theme" is clicked |

## Menu items

- **Open [App]** — one item per app (except Settings, which has its own entry)
- **Settings → Wallpaper** — opens Settings directly in the Wallpaper section
- **Toggle Theme** — switches between light and dark mode

## contentData routing

When `onOpenApp` is called with a `contentData` object (instead of a `nodeId` string),
the handler in `FdeDesktopContent` passes it directly to `openApp`:

```
ContextMenu → onOpenApp('settings', { initialSection: 'wallpaper' })
  → handleOpenApp detects object type
  → openApp('settings', { contentData: { initialSection: 'wallpaper' } })
  → SettingsApp reads window.contentData.initialSection → opens in Wallpaper
```

This mechanism is generic — any app can receive `contentData` via the context menu
or any other caller.
