---
title: Notification Center
created: 2026-09-10
updated: 2026-09-10
type: entity
tags: [notification-center, taskbar, desktop-store, i18n]
sources: [packages/core/src/components/NotificationCenter/NotificationCenter.tsx, packages/core/src/components/Taskbar/Taskbar.tsx, packages/core/src/i18n/locales/en/notifications.json]
---

# Notification Center

System-tray notification panel: the bell button that lives in the [[taskbar]]
plus the popover that lists, reads and clears the notifications held by
[[desktop-store]]. Introduced 2026-09-10 (roadmap **F2.5**), replacing the
inline `Popover` previously embedded in `Taskbar.tsx`.

## Files

| File | Role |
| ---- | ---- |
| `components/NotificationCenter/NotificationCenter.tsx` | Bell trigger, unread badge and panel |
| `components/NotificationCenter/NotificationCenter.module.css` | Trigger, badge, dropdown, card, thumbnail-free layout |
| `components/NotificationCenter/index.ts` | Default re-export |
| `components/NotificationCenter/NotificationCenter.test.tsx` | Component tests |

## Props

None — the component reads and mutates the store directly. It is mounted by
the taskbar:

```tsx
<NotificationCenter />
```

## Behavior

### Trigger

- `data-testid="notification-trigger"`, `aria-expanded={opened}` and a
  localized `aria-label` (`taskbar.showNotifications` / `hideNotifications`).
- Bell glyph is `FcAlarmClock` (the `fc` icon set has no `FcBell`), resolved
  through `useFcIconElement` — the element hook, not `useFcIcon`, so no
  component is created during render.
- Unread badge (`role="status"`, `aria-label=taskbar.unreadCount`) only renders
  while `unreadCount > 0`.

### Panel

A Mantine `Popover` (`position="top-end"`, `withArrow`, `keepMounted`) holding:

- Header with the title and two `ActionIcon`s: **mark all as read** (disabled
  at zero unread) and **clear all** (disabled when empty).
- The notification list, or an empty-state `Notification`
  (`empty.title` / `empty.message`) when there is nothing to show.
- Each entry renders an `AppIcon` from `notification.fcIcon` (when present),
  title, message, an unread dot, and a `<time>` element with the arrival time
  formatted via `toLocaleTimeString(i18n.language)`.
- Each card carries `data-testid="notification-<id>"` and
  `data-unread="true|false"`.

### Read tracking and arrival times

Read state is **component-local**; arrival timestamps belong to the store:

- `readIds: ReadonlySet<string>` — ids the user has activated or marked read.
- `receivedAt` — stamped by `addNotification` when the item enters the store.
  The component previously kept a `Map<string, number>` cache in a ref and
  stamped unseen ids with `Date.now()` while rendering, which is an impure
  read (ref access + non-idempotent clock) that React Compiler rejects; the
  timestamp now travels with the notification.
- Clicking a card activates it (`activate`) and marks it read; clicking the
  close button dismisses it via `removeNotification` (the click is stopped so
  it does not also activate the card).
- A notification with `autoClose > 0` self-dismisses after that many ms.
- When `notifications.length` grows past the previous count, the panel
  auto-opens (behaviour carried over from the previous inline tray).

## Store contract

The tray consumes the store:

```typescript
notifications: TrayNotification[]; // NotificationItem & { receivedAt: number }
addNotification: (notification: NotificationItem) => void; // stamps receivedAt
removeNotification: (id: string) => void;
```

Read/mark-all state is deliberately not persisted. See [[desktop-store]] and
[[ui-hooks]].

## i18n

All strings come from the `notifications` namespace ([[i18n]]):

| Key | Use |
| --- | --- |
| `taskbar.showNotifications` / `hideNotifications` | Trigger aria-label |
| `taskbar.unreadCount` | Badge aria-label (pluralized) |
| `notifCenter.title` | Panel header |
| `notifCenter.markAllRead` / `notifCenter.clearAll` | Header actions |
| `notifCenter.dismiss` | Card close aria-label |
| `empty.title` / `empty.message` | Empty state |

## Related

- [[taskbar]] — Host component
- [[desktop-store]] — `notifications` state
- [[ui-hooks]] — `useNotifications` used by producers
- [[i18n]] — Translation namespace
