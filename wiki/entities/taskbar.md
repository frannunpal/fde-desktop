---
title: Taskbar
created: 2025-01-23
updated: 2026-09-10
type: entity
tags: [taskbar, component, fde-desktop]
sources: []
---

# Taskbar

Component that represents the desktop taskbar. Shows the Launcher, open window buttons, language selector and system clock.

## Purpose

The Taskbar component provides:
- Quick access to the Application Launcher
- Indicators for open windows (WindowButton)
- Dynamic language selector
- System clock/calendar
- Context menu with actions

## Props

```typescript
interface TaskbarProps {
  calendarSlot?: React.ReactNode;
}
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `calendarSlot` | `ReactNode` | - | Slot for custom calendar |

## Subcomponents

- `Launcher` — Main button to open apps
- `WindowButton` — Buttons for each open window
- `LanguageSelector` — Interface language selector
- `NotificationCenter` — System tray bell with unread badge and panel (see [[notification-center]])
- `TaskbarContextMenu` — Bar context menu

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useDesktopStore` | Open windows, current focus |
| `useSettingsStore` | User theme, language settings |
| `useClock` | Current time and date |
| `useTranslation` | Internationalization (i18n) |

## Related

- [[launcher]] — Application launcher component
- [[window]] — Window entity
- [[desktop]] — Desktop container
- [[notification-center]] — Notification tray

## Implementation Notes

The taskbar uses Framer Motion for animations and supports theme customization through the settings store. Window buttons show the window icon and title, with click to focus and right-click for context menu.

The notification tray renders `<NotificationCenter />` instead of an inline `Popover`; all its strings come from the `notifications` namespace ([[i18n]]).