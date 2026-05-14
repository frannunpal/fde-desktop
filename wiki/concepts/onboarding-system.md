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

## Related

- [[onboarding-store]]
- [[pick-selector-store]]
- [[onboarding-editor]]
- [[welcome-app]]
