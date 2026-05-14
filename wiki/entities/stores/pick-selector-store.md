---
title: Pick Selector Store
created: 2026-05-13
updated: 2026-05-13
type: entity
tags: [pick-selector, store, zustand, onboarding, css-selector]
sources: [packages/core/src/stores/pickSelectorStore.ts]
---

# Pick Selector Store

Store Zustand para la comunicación cross-window durante la selección visual de elementos CSS.

## Descripción

`pickSelectorStore` media entre la ventana hija (`OnboardingEditorApp`) y la ventana padre (la app que se está editando) durante la selección visual de elementos:

1. **Activar modo pick**: la ventana hija inicia el modo → la ventana padre muestra highlights en elementos clickeables
2. **Seleccionar**: al hacer clic en un elemento de la ventana padre, se guarda el selector CSS
3. **Finalizar**: "Done" cierra el modo; "Cancel" lo aborta

## API — PickSelectorState

| Campo / Método | Tipo | Descripción |
|---------------|------|-------------|
| `active` | `boolean` | ¿Modo pick selector activo? |
| `parentAppId` | `string \| null` | ID de la ventana padre que se está editando |
| `result` | `PickSelectorResult \| null` | Resultado de la última selección |
| `error` | `string \| null` | Mensaje de error si falló |
| `startPick(parentAppId)` | `(string) => void` | Iniciar modo pick |
| `setPick(result)` | `(PickSelectorResult) => void` | Actualizar selector sin cerrar |
| `donePick()` | `() => void` | Finalizar selección |
| `cancelPick()` | `() => void` | Cancelar selección |

## PickSelectorResult

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `selector` | `string` | CSS selector (ej. `[data-testid='hero']`) |
| `html` | `string` | outerHTML del elemento (para preview) |
| `tagName` | `string` | Tag name del elemento |

## Related

- [[onboarding-store]]
- [[onboarding-editor]]
- [[onboarding-system]]
