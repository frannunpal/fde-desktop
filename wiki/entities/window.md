---
title: Window
created: 2025-01-23
updated: 2026-07-06
type: entity
tags: [window, component, fde-desktop]
sources:
  [
    packages/core/src/components/Window/Window.tsx,
    packages/core/src/components/Window/Window.module.css,
    packages/core/src/components/Window/helperRegistry.ts,
    packages/core/src/components/Window/PickSelectorOverlay.tsx,
  ]
---

# Window

Draggable, resizable application window. Contains the app content, title bar, window controls, and onboarding tour/editor buttons.

## Purpose

The Window provides:
- Draggable title bar
- Resizable borders (via react-rnd)
- Minimize/Maximize/Close buttons
- Focus management (z-index ordering)
- Onboarding tour button (🎯) and editor button (✏️)
- App component lazy-loading via helperRegistry

## Props

Windows are created via `openWindow()` from `desktopStore`, not directly.

## Window Entity

```typescript
interface WindowEntity {
  id: string;
  title: string;
  content: string;  // App ID
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  isMinimized: boolean;
  isMaximized: boolean;
  icon?: string;
  fcIcon?: string;
  contentData?: Record<string, unknown>;  // Passed to app on open
}
```

## Title Bar Buttons

The title bar shows:

| Button | Condition | Description |
|--------|-----------|-------------|
| 🎯 Tour | `hasOnboarding` is true | Starts the onboarding tour for this app |
| ✏️ Editor | `isDev()` is true | Opens the OnboardingEditorApp to edit tours |
| 🟢 Minimize | Always | Minimizes window to taskbar |
| ⬜ Maximize | Always | Maximizes/restores window size |
| ❌ Close | Always | Closes window (with dirty-check modal if needed) |

## Onboarding Tour Integration

The Window component integrates with the onboarding system:

1. **Tour button (🎯)** — Visible when the app has registered onboarding steps via `useRegisterOnboarding`
2. **Editor button (✏️)** — Visible only in dev mode, opens the OnboardingEditorApp
3. **OnboardingTourRenderer** — Renders the tour overlay via `createPortal` to `document.body` with `position: fixed` for stable positioning (no jitter when dragging/minimizing)

## PickSelectorOverlay

When editing a tour, the PickSelectorOverlay allows selecting UI elements to target:

```typescript
function generateSelector(el: Element): string
```

Selector priority:
1. `data-onboarding-tour-id` (most stable, explicitly for tours)
2. `data-testid`
3. `aria-label`
4. `id`
5. `data-windowid`
6. nth-child path (max 5 levels, fallback)

## App Registry (helperRegistry)

Apps are registered in `CORE_REGISTRY` via `initCoreRegistry()`. Each entry maps an app ID to its lazy-loaded component:

```typescript
export const CORE_REGISTRY: Record<string, AppRegistryEntry> = {};

export function getAppComponent(content: string): AppComponent;
export function getAppName(content: string): string | undefined;
export function isLazyApp(content: string): boolean;
```

Core apps registered: files, settings, notepad, image-viewer, pdf, uploader, menuedit, device-info, calendar, calculator, wiki, onboarding-editor.

## Behavior

- Click title bar to drag
- Drag borders/corners to resize
- Click to bring to front (focus)
- Double-click title bar to maximize
- Minimize hides to taskbar (with framer-motion animation)
- Close triggers dirty-check modal if app has unsaved changes

### Minimize Animation

The minimize animation uses framer-motion `useAnimationControls`. When minimizing:

1. The window's position relative to its taskbar button is calculated via `getRect(win.id)` from `WindowButtonRegistry`
2. A framer-motion variant (`minimizeVariant`) animates the window shrinking toward the taskbar button
3. After the animation completes, `minimizeWindow(win.id)` is called to update the store

The same animation plays whether the user clicks the window's own minimize button or the taskbar button (via the `minimizeRequest` signal in `WindowButtonRegistry`).

```tsx
const handleMinimize = useCallback(async () => {
  const rect = getRect(win.id);
  if (rect) {
    const winCenterX = win.x + win.width / 2;
    const winCenterY = win.y + win.height / 2;
    const btnCenterX = rect.left + rect.width / 2;
    const btnCenterY = rect.top + rect.height / 2;
    await controls.start(minimizeVariant(btnCenterX - winCenterX, btnCenterY - winCenterY));
  } else {
    await controls.start({ ...animVariants.exit, transition: easeIn });
  }
  minimizeWindow(win.id);
}, [getRect, win.id, win.x, win.y, win.width, win.height, controls, animVariants, easeIn, minimizeWindow]);
```

## Implementation Notes

### react-rnd dragHandleClassName

> **CRITICAL:** `dragHandleClassName` must receive a SINGLE class name. CSS Modules `composes` concatenates multiple classes, which breaks react-rnd's drag detection.

**Wrong:**
```tsx
// titleBar class uses composes, returns "titleBar flexRow"
dragHandleClassName={classes.titleBar}  // BREAKS!
```

**Correct:**
```css
/* Create a dedicated class without composes */
.dragHandle {
  touch-action: none;
}
```
```tsx
dragHandleClassName={classes.dragHandle}  // Single class
```

### Traffic Light Controls

Window control buttons (macOS style) have standardized size of **14px** via `TRAFFIC_LIGHT_SIZE` constant in `WindowControlStyles.tsx`.

### TitleBar Sizing

- `min-height: 48px` (not fixed height)
- Uniform `padding: 10px` on all sides
- `align-items: center` for vertical centering

## Related

- [[desktop]] — Container
- [[taskbar]] — Window buttons
- [[window-hooks]] — Window management hooks
- [[desktop-icon]] — Also uses positioning logic
- [[onboarding-system]] — Tour system
- [[onboarding-store]] — Tour state
