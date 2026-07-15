---
title: Onboarding Editor App
created: 2026-05-13
updated: 2026-05-13
type: entity
tags: [onboarding-editor, onboarding, editor, core-app]
sources: [packages/core/src/components/Apps/OnboardingEditorApp/OnboardingEditorApp.tsx]
---

# Onboarding Editor App

Editor visual para crear y editar tours de onboarding dentro del desktop.

## Descripción

`OnboardingEditorApp` se abre como ventana hija desde una app padre (ej. `WelcomeApp`) y proporciona:
- **Timeline de pasos** (izquierda): lista de pasos del tour con selector visual de elementos
- **Editor TipTap** (derecha): editor markdown para el contenido de cada paso

## Props / ContentData

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `appId` | `string` | ID de la app padre para la que se edita el tour |
| `steps` | `OnboardingTourStep[]` | Pasos iniciales del tour |

## Stores Used

| Store | Propósito |
|-------|-----------|
| `usePickSelectorStore` | Modo de selección visual de elementos CSS en la ventana padre |
| `useOnboardingStore` | Sincronización de pasos editados hacia la ventana padre |

## Hooks Used

| Hook | Propósito |
|------|-----------|
| `useTranslation('onboarding')` | i18n para textos del editor |

## Componentes internos

- **Timeline** (`@mantine/core`): navegación visual entre pasos
- **TipTapEditorLazy**: editor markdown lazy-loaded para contenido de cada paso
- **TextInput / NumberInput**: edición de metadatos del paso (título, orden)

## Flujo de trabajo

1. La app padre abre `OnboardingEditorApp` como ventana hija pasando `appId` y `steps`
2. El usuario selecciona pasos en la timeline
3. Usa **"Pick Selector"** para señalar visualmente elementos CSS en la ventana padre
4. Edita contenido markdown en TipTap
5. Los cambios se sincronizan automáticamente con `onboardingStore` → la ventana padre refleja las ediciones

## Related

- [[onboarding-store]]
- [[pick-selector-store]]
- [[onboarding-system]]
- [[welcome-app]]
