---
title: App Menu Bar
created: 2025-01-23
updated: 2025-01-23
type: entity
tags: [menu-bar, component]
sources: []
---

# App Menu Bar

Customizable menu bar for application windows. Provides menus, switches, sliders, and action buttons.

## Features

- Menu dropdowns with items
- Toggle switches
- Slider controls
- Action buttons

## Usage

```typescript
const menuBar = buildMenuBar(window);
// Returns array of MenuBarElement
```

## Elements

| Type | Description |
|------|-------------|
| `Menu` | Dropdown menu |
| `Switch` | Toggle switch |
| `Slider` | Range slider |
| `Button` | Action button |
| `Divider` | Visual separator |

## Related

- [[window]] — Container component
- [[window-hooks]] — Menu builder hooks
