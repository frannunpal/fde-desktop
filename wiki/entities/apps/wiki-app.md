---
title: Wiki App
created: 2026-05-13
updated: 2026-05-13
type: entity
tags: [wiki-app, documentation, iframe, core-app]
sources: [packages/core/src/components/Apps/WikiApp/WikiApp.tsx]
---

# Wiki App

Visor de la documentación wiki dentro del desktop mediante un iframe.

## Descripción

`WikiApp` carga `wiki/index.html` en un iframe a pantalla completa dentro de una ventana del desktop. Soporta sincronización de tema claro/oscuro con el desktop mediante `postMessage`.

## Props

`WindowContentProps` estándar — recibe `notifyReady` y `window` de la infraestructura de ventanas.

## Stores Used

| Store | Propósito |
|-------|-----------|
| `useSettingsStore` | Leer `theme.mode` para sincronizar tema con el iframe |

## Hooks Used

| Hook | Propósito |
|------|-----------|
| `useTranslation('common')` | Título y aria-label de la ventana |

## Comunicación con el iframe

La app usa `postMessage` bidireccional:

| Dirección | Tipo | Datos | Propósito |
|-----------|------|-------|-----------|
| iframe → app | `wiki-ready` | — | El iframe notifica que está listo |
| app → iframe | `fde-theme` | `{ mode: 'light' \| 'dark' }` | Sincronizar tema |

## URL

```ts
const WIKI_URL = `${import.meta.env.BASE_URL}wiki/index.html`;
```

## Estilos

CSS Modules en `WikiApp.module.css` — iframe ocupa el 100% del contenedor.

## Related

- [[wiki-system]]
- [[documentation-index]]
