---
title: Onboarding System
created: 2026-05-13
updated: 2026-05-13
type: concept
tags: [onboarding, tour, architecture, cross-window, zustand]
sources: [packages/core/src/stores/onboardingStore.ts, packages/core/src/stores/pickSelectorStore.ts, packages/core/src/hooks/useRegisterOnboarding.ts, packages/core/src/hooks/useHasOnboarding.ts]
---

# Onboarding System

Sistema de tours guiados para apps del desktop, con editor visual integrado.

## Descripción

El sistema de onboarding permite que cada app registre un tour paso a paso que guía al usuario por su interfaz. Se compone de tres capas:

1. **Registro + renderizado** (ventana padre): la app registra pasos y los muestra con `@gfazioli/mantine-onboarding-tour`
2. **Editor visual** (ventana hija): `OnboardingEditorApp` permite crear/editar pasos con selector CSS
3. **Comunicación cross-window**: `pickSelectorStore` media entre ambas ventanas

## Arquitectura

```
┌──────────────────────────────────────┐
│  Ventana Padre (App)                 │
│  ┌────────────────────────────────┐  │
│  │ OnboardingTour (mantine)       │  │
│  │ • Lee steps de onboardingStore │  │
│  │ • Muestra highlights en CSS    │  │
│  └────────────────────────────────┘  │
│  useRegisterOnboarding(appId, steps) │
└──────────┬───────────────────────────┘
           │ postMessage / store
┌──────────▼───────────────────────────┐
│  Ventana Hija (OnboardingEditorApp)  │
│  ┌────────────┐  ┌────────────────┐  │
│  │ Timeline   │  │ TipTap Editor  │  │
│  │ (pasos)    │  │ (contenido)    │  │
│  └────────────┘  └────────────────┘  │
│  [Pick Selector] ← pickSelectorStore  │
└──────────────────────────────────────┘
```

## Componentes del sistema

### Stores

| Store | Propósito |
|-------|-----------|
| `onboardingStore` | Registro de pasos por app + persistencia de tours completados |
| `pickSelectorStore` | Modo de selección CSS cross-window |

### Hooks

| Hook | Descripción |
|------|-------------|
| `useRegisterOnboarding(appId, steps)` | Registra pasos al montar la app |
| `useHasOnboarding(appId)` | Verifica si una app tiene onboarding registrado |

### Apps

| App | Rol |
|-----|-----|
| `OnboardingEditorApp` | Editor visual de pasos (timeline + TipTap + pick selector) |

## Flujo

### Crear/Editar un tour

1. Usuario abre `OnboardingEditorApp` desde la app (ej. WelcomeApp → "Edit Onboarding")
2. Editor muestra pasos existentes (de `onboardingStore`) en timeline
3. **Pick Selector**: hace clic en elementos de la ventana padre → captura selector CSS
4. Edita contenido markdown en TipTap
5. Cambios se sincronizan a `onboardingStore` en tiempo real → ventana padre refleja

### Ejecutar un tour

1. App llama `useRegisterOnboarding(appId, steps)` al montar
2. Si `!isTourCompleted(appId)`, muestra el tour
3. Al finalizar, `markTourCompleted(appId)` → persiste en localStorage
4. Próximo montaje: tour no se repite

## Selectores CSS

Los pasos del tour apuntan a elementos mediante selectores CSS:

- `data-testid="..."` → recomendado para estabilidad
- Clases CSS → alternativo pero frágil ante refactors
- El editor Pick Selector genera selectores automáticamente del elemento clickeado

## Overlays

Los overlays del tour se renderizan con **`React.createPortal`** (no Mantine Portal) para evitar conflictos con la jerarquía de ventanas del desktop. Se usa `data-testid="window-{appId}"` para scoping por ventana.

## Troubleshooting: Tour Navigation

### Next button causes infinite loop (fixed)

**Symptom:** Clicking Next advances briefly then reverts to step 1. Console shows `nextStep` called repeatedly with `currentIndex: 0`.

**Root cause:** The `useEffect` for auto-start had `tour` in its dependency array. `tour` is a new object every render (returned by `useTourState`), causing the effect to re-run on every render and call `startTour()` → `setCurrentStepIndex(0)`.

**Fix:** Remove `tour` from the dependency array. `startTour` is stable (wrapped in `useCallback`), so it only needs to run on mount or when `steps` change.

```tsx
// ❌ Wrong — tour changes every render
useEffect(() => {
  if (shouldAutoStart && steps.length > 0) tour.startTour();
}, [shouldAutoStart, steps.length, tour]);

// ✅ Correct — only runs on mount / steps change
useEffect(() => {
  if (shouldAutoStart && steps.length > 0) tour.startTour();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [shouldAutoStart, steps.length]);
```

### Popover "flashes" or disappears on step change

**Symptom:** When clicking Next, the popover briefly shows the new step then disappears or reverts.

**Root cause:** The `setTimeout(measure, 50)` in the measurement effect fires before `scrollIntoView` completes, capturing wrong coordinates.

**Fix:** Remove the initial `setTimeout(measure, 50)` — the `setInterval(measure, 100)` already handles re-measurement after scroll completes.

## Selector Validation in Editor

When editing a step in the `OnboardingEditorApp`, the editor now validates the CSS selector in real-time:

- **Valid selector** ✅ → The matching DOM element gets a blue outline (`3px solid #228be6`) and a green ✓ appears next to the input
- **Invalid selector** ❌ → The input shows an error message "Selector does not match any element" and a red ✗
- **No selector** → No validation state

This helps debug whether a tour step's selector is correctly targeting the intended element.

```tsx
// In OnboardingEditorApp, when currentStep?.id changes:
useEffect(() => {
  // Clean up previous highlight
  document.querySelectorAll('[data-onboarding-highlight]').forEach(el => {
    el.removeAttribute('data-onboarding-highlight');
    (el as HTMLElement).style.outline = '';
  });

  if (!currentStep?.id) {
    setSelectorValid(null);
    return;
  }

  try {
    const el = document.querySelector(currentStep.id);
    if (el) {
      (el as HTMLElement).style.outline = '3px solid var(--mantine-color-blue-filled, #228be6)';
      (el as HTMLElement).style.outlineOffset = '2px';
      el.setAttribute('data-onboarding-highlight', 'true');
      setSelectorValid(true);
    } else {
      setSelectorValid(false);
    }
  } catch {
    setSelectorValid(false);
  }
}, [currentStep?.id]);
```

## Related

- [[onboarding-store]]
- [[pick-selector-store]]
- [[onboarding-editor]]
- [[welcome-app]]
