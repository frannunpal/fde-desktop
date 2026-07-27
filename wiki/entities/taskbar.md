---
title: Taskbar
created: 2025-01-23
updated: 2026-07-06
type: entity
tags: [taskbar, component, fde-desktop]
sources:
  [
    packages/core/src/components/Taskbar/Taskbar.tsx,
    packages/core/src/components/Taskbar/Taskbar.module.css,
  ]
---

# Taskbar

Desktop taskbar showing the Launcher, open window buttons, language selector, notifications, theme toggle, and system clock with calendar.

## Purpose

The Taskbar provides:
- Quick access to the Application Launcher
- Indicators for open windows (WindowButton)
- Notification popover
- Dynamic language selector
- Theme toggle (dark/light)
- System clock with date tooltip and calendar popover
- Context menu with actions

## Props

```typescript
interface TaskbarProps {
  calendarSlot?: React.ReactNode;
}
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `calendarSlot` | `ReactNode` | - | Slot for custom calendar (populated by FdeDesktopContent with DatePicker) |

## Window Button Click Behavior

Clicking a window button in the taskbar follows this logic:

| Window state | Click behavior |
|-------------|----------------|
| Minimized | Restores + focuses |
| Visible and focused | Minimizes (with framer-motion animation via `requestMinimize`) |
| Visible but not focused | Focuses (does NOT minimize) |

This is determined by comparing the clicked window's ID with the window that has the highest zIndex.

### Minimize Animation

When minimizing from the taskbar, the `WindowButtonRegistry`'s `requestMinimize(id)` signal is used instead of calling `minimizeWindow()` directly. The `Window` component listens for this signal and runs the framer-motion minimize animation before actually minimizing.

```typescript
// Taskbar — sends signal
const { requestMinimize } = useWindowButtonRegistry();

// When window is focused → minimize with animation
requestMinimize(id);

// Window — listens for signal
const { minimizeRequest, consumeMinimizeRequest } = useWindowButtonRegistry();

useEffect(() => {
  if (minimizeRequest === win.id) {
    handleMinimize();  // Runs framer-motion animation
    consumeMinimizeRequest();
  }
}, [minimizeRequest, win.id, handleMinimize, consumeMinimizeRequest]);
```

This ensures the minimize animation plays regardless of whether the user clicks the window's own minimize button or the taskbar button.

## Subcomponents

- `Launcher` — Main button to open apps
- `WindowButton` — Buttons for each open window
- `LanguageSelector` — Interface language selector
- `NotificationItemWithAutoClose` — Auto-dismissing notification
- `TaskbarContextMenu` — Bar context menu

## System Tray

The right side of the taskbar contains:
- **Notification button** — Opens notification popover (bell icon)
- **Language selector** — Switch interface language
- **Theme toggle** — ☀️/🌙 dark/light mode switch
- **Clock** — Shows current time, hover for full date tooltip, click for calendar

## Hooks Used

| Hook | Purpose |
|------|---------|
| `useDesktopStore` | Open windows, current focus |
| `useSettingsStore` | User theme, language settings |
| `useClock` | Current time and date |
| `useTranslation` | Internationalization (i18n) |
| `useWindowButtonRegistry` | Window button position tracking |
| `useTaskbarContextMenu` | Context menu state |

## Related

- [[launcher]] — Application launcher component
- [[window]] — Window entity
- [[desktop]] — Desktop container
