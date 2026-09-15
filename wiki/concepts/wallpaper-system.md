---
title: Wallpaper System
created: 2026-09-10
updated: 2026-09-10
type: concept
tags: [wallpaper, desktop, settings-store]
sources: [packages/core/src/components/Desktop/Desktop.tsx, packages/core/src/components/Desktop/WebGLWallpaperCanvas.tsx, packages/core/src/components/Desktop/wallpaperShaders.ts, packages/core/src/constants/wallpaper.ts, packages/core/src/stores/settingsStore.ts]
---

# Wallpaper System

Modular background system of the [[desktop]]. A single setting —
`wallpaperModule` in [[settings-store]] — selects which renderer paints the
desktop background. The Settings App exposes the selector as
**Static Image | Gradient | Live**.

## Modules

| `wallpaperModule` | Renderer | Persisted config |
| ----------------- | -------- | ---------------- |
| `default` | Static image (`wallpaper` CSS URL) | `wallpaper` |
| `gradient` | CSS gradient built by `buildGradientCSS()` | `gradientConfig`, `wallpaperHasNoise`, `wallpaperNoiseOpacity` |
| `webgl` | Animated WebGL shader canvas | `wallpaperShader`, `wallpaperShaderSpeed`, `wallpaperShaderIntensity` |

[[desktop]] mounts the renderers as a third branch:

```tsx
{wallpaperModule === 'webgl' && (
  <WebGLWallpaperCanvas preset={...} speed={...} intensity={...} />
)}
```

The gradient module keeps its CSS background; the live module paints the
background itself, so `Desktop` clears `backgroundImage` for it.

## Live Wallpapers (WebGL)

Added 2026-09-10 (roadmap **F2.6**). The live module renders a fullscreen
shader background on a WebGL1 context.

### Files

| File | Role |
| ---- | ---- |
| `components/Desktop/wallpaperShaders.ts` | Vertex shader + 3 fragment shaders (plasma, aurora, waves) |
| `components/Desktop/WebGLWallpaperCanvas.tsx` | Canvas host, context/program lifecycle, render loop |
| `components/Apps/SettingsApp/sections/WPModule/WebGLWallpaperModule.tsx` | Preset `SegmentedControl` + speed/intensity sliders |
| `constants/wallpaper.ts` | Presets list, defaults, slider bounds, DPR cap |

### Geometry and shaders

A single **fullscreen triangle** covers the viewport — three vertices, one
`drawArrays(TRIANGLES, 0, 3)`:

```typescript
context.bufferData(
  context.ARRAY_BUFFER,
  new Float32Array([-1, -1, 3, -1, -1, 3]),
  context.STATIC_DRAW,
);
```

All shaders are GLSL ES 1.00 (`precision mediump float`). The shared vertex
shader passes positions through; each fragment shader receives three uniforms:

| Uniform | Meaning |
| ------- | ------- |
| `u_resolution` | Canvas size in device pixels |
| `u_time` | Accumulated animation time (speed-scaled) |
| `u_intensity` | Brightness multiplier |

`WALLPAPER_FRAGMENT_SHADERS` maps `WallpaperShaderPreset` → source. Presets in
display order: `plasma`, `aurora`, `waves` (`WALLPAPER_SHADER_DEFAULT =
'plasma'`).

### Lifecycle and performance guards

The render effect re-runs only when `preset` changes; `speed`/`intensity` are
read from a ref so slider drags do not rebuild the program.

- **Game loop:** `requestAnimationFrame`; frame delta clamped to `0.1s` so a
  tab restore or GC pause never makes the shader jump.
- **Hidden tab:** `visibilitychange` → `stop()` when `document.hidden`, restart
  on return.
- **Reduced motion:** `prefers-reduced-motion: reduce` stops the loop and
  repaints a single static frame (`elapsed = 0`); the media query is observed
  for live changes.
- **DPR cap:** backing store is sized at
  `min(devicePixelRatio, WALLPAPER_MAX_PIXEL_RATIO = 1.5)` — a fill-rate guard.
- **Resize:** `ResizeObserver` re-sizes the canvas and repaints once while the
  loop is paused.
- **Cleanup:** the effect teardown deletes the program/buffer, disconnects the
  observer and removes listeners; unmount additionally calls
  `WEBGL_lose_context.loseContext()` (a canvas can only ever acquire one
  context, so it is released with the canvas, never on preset change).
- **Fallback:** the canvas carries `DEFAULT_GRADIENT_CSS` as poster + fallback —
  visible before the first frame and whenever WebGL is unavailable (missing
  context or shader compile failure).

The canvas is `data-testid="webgl-wallpaper"`, `aria-hidden="true"` and
`pointer-events: none`.

### Settings

| Setting | Default | Bounds |
| ------- | ------- | ------ |
| `wallpaperShader` | `plasma` | `plasma \| aurora \| waves` |
| `wallpaperShaderSpeed` | `1` | `0.1 – 3` (step `0.1`) |
| `wallpaperShaderIntensity` | `1` | `0.2 – 2` (step `0.05`) |

Set via `setWallpaperShader`, `setWallpaperShaderSpeed`,
`setWallpaperShaderIntensity`. Switching to `webgl` deliberately leaves the
static `wallpaper` untouched — the shader has its own config.

## Related

- [[desktop]] — Host component
- [[settings-store]] — `wallpaperModule` and shader state
- [[settings-app]] — Wallpaper section UI
- [[folder-structure]] — Where the wallpaper modules live
