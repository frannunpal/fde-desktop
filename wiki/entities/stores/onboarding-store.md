---
title: Onboarding Store
created: 2026-05-13
updated: 2026-05-13
type: entity
tags: [onboarding, store, zustand, tour]
sources: [packages/core/src/stores/onboardingStore.ts]
---

# Onboarding Store

Store Zustand para el estado de los tours de onboarding.

## Descripción

`onboardingStore` gestiona dos responsabilidades:

1. **Registro de pasos**: cada app registra sus pasos de tour al montarse. El store centraliza todos los pasos por `appId`.
2. **Persistencia de tours completados**: tracks en `localStorage` qué tours ya se han completado para no repetirlos.

## API — OnboardingState

| Campo / Método | Tipo | Descripción |
|---------------|------|-------------|
| `steps` | `Record<string, OnboardingTourStep[]>` | Pasos registrados por app |
| `registerSteps(appId, steps)` | `(string, OnboardingTourStep[]) => void` | Registrar pasos para una app |
| `unregisterSteps(appId)` | `(string) => void` | Eliminar pasos (cuando app desmonta) |
| `hasSteps(appId)` | `(string) => boolean` | ¿Tiene la app onboarding? |
| `getSteps(appId)` | `(string) => OnboardingTourStep[]` | Obtener pasos de una app |
| `updateSteps(appId, steps)` | `(string, OnboardingTourStep[]) => void` | Actualizar pasos (desde editor) |

## API — Persistencia (funciones exportadas)

| Función | Firma | Descripción |
|---------|-------|-------------|
| `getCompletedTours()` | `() => string[]` | Tours completados desde localStorage |
| `markTourCompleted(appId)` | `(string) => void` | Marcar tour como completado |
| `isTourCompleted(appId)` | `(string) => boolean` | ¿Tour ya completado? |
| `resetTourCompleted(appId)` | `(string) => void` | Reiniciar tour (para testing) |

## Storage Key

```ts
const ONBOARDING_KEY = 'fde-desktop:onboarding-completed';
```

## Dependencia externa

Usa `OnboardingTourStep` de `@gfazioli/mantine-onboarding-tour`.

## Related

- [[onboarding-editor]]
- [[pick-selector-store]]
- [[onboarding-system]]
