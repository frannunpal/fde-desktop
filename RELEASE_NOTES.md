# Release Notes — UX Polish Batch

> Fecha: 2026-07-11
> Rama: `cities-app`

---

## Resumen

Batch de mejoras UX derivadas del Adversarial UX Test (persona "Don Pepe Martínez", 67 años). Se abordaron 4 issues: empty state visual en FilesApp, feedback animado al crear archivos, atajo de teclado para el lanzador, y botones de creación rápida en la toolbar de FilesApp.

---

## Cambios

### #1 — Empty state visual en FilesApp

**Problema:** Al abrir una carpeta vacía se mostraba una pantalla en blanco. El usuario pensaba que la app se había roto.

**Solución:**
- Añadido icono SVG de carpeta con transparencia (opacity 0.5)
- Mensaje: *"You must add content to be able to see it in this folder"*
- Todo centrado vertical y horizontalmente

**Archivos modificados:**
- `packages/core/src/components/Apps/FilesApp/components/FileList.tsx`
- `packages/core/src/components/Apps/FilesApp/components/FileList.module.css`

---

### #2 — Feedback visual animado al crear archivos/carpetas

**Problema:** Al crear un archivo o carpeta desde el menú contextual se mostraba un toast de notificación, que resultaba intrusivo.

**Solución:**
- Eliminado `addNotification` de `createFile`/`createFolder` en el store
- Añadido `lastCreatedNodeId` al store de estado global
- El item recién creado hace una animación **pop-in** (scale 0.5 → 1.1 → 1 con cubic-bezier elástico) durante 400ms
- El ID se resetea automáticamente tras 500ms

**Archivos modificados:**
- `packages/core/src/stores/desktopStore.ts`
- `packages/core/src/interfaces/IDesktopState.ts`
- `packages/core/src/components/Apps/FilesApp/components/FileList.tsx`
- `packages/core/src/components/Apps/FilesApp/components/FileList.module.css`
- `packages/core/src/interfaces/IFileListProps.ts`

---

### #3 — Atajo de teclado Ctrl+Space para el lanzador

**Problema:** No había forma de abrir el lanzador sin ratón. La tecla Super está reservada por el sistema operativo.

**Solución:**
- Añadido listener global `Ctrl+Space` que abre/cierra el lanzador
- El botón del lanzador ahora tiene un tooltip *"Ctrl+Space"* (600ms de delay)
- Al cerrar con Ctrl+Space se limpia el query de búsqueda

**Archivos modificados:**
- `packages/core/src/components/Launcher/Launcher.tsx`

---

### #4 — Botones New Folder / New File en toolbar de FilesApp

**Problema:** No había botones de creación rápida en la toolbar. El usuario tenía que usar el menú contextual.

**Solución:**
- Añadidos dos botones 📁 (New Folder) y 📄 (New File) en la toolbar, justo después del botón Home
- Abren la misma ventana de creación que el menú contextual
- Pasan el `currentFolderId` como `parentId` para crear en la carpeta actual
- Tooltips y traducciones EN/ES

**Archivos modificados:**
- `packages/core/src/components/Apps/FilesApp/FilesApp.tsx`
- `packages/core/src/i18n/locales/en/apps.json`
- `packages/core/src/i18n/locales/es/apps.json`

---

## Tests

### Unitarios — 1884 tests · 179 files ✅

| Suite | Tests nuevos | Estado |
|-------|:------------:|:------:|
| `FileList.test.tsx` | 5 | ✅ |
| `FilesApp.test.tsx` | +5 | ✅ |
| `Launcher.test.tsx` | +4 | ✅ |
| `desktopStore.test.ts` | +3 | ✅ |
| **Total nuevos** | **17** | ✅ |

### E2E — 190 passed · 14 skipped · 36 pre-existing failures ✅

| Suite | Tests nuevos | Estado |
|-------|:------------:|:------:|
| `launcher-keyboard-shortcut.e2e.spec.ts` | 4 | ✅ |
| `files-toolbar.e2e.spec.ts` | 5 | ✅ |
| **Total nuevos** | **9** | ✅ |

> Los 36 fallos E2E restantes son pre-existentes y no relacionados con estos cambios (Cities Theatre, clipboard, uploader, welcome-app, launcher-folders).

---

## Archivos nuevos

| Archivo | Descripción |
|---------|-------------|
| `tests/e2e/launcher-keyboard-shortcut.e2e.spec.ts` | Tests E2E para Ctrl+Space |
| `tests/e2e/files-toolbar.e2e.spec.ts` | Tests E2E para botones New Folder/File y empty state |
| `packages/core/src/components/Apps/FilesApp/components/FileList.test.tsx` | Tests unitarios para FileList (empty state + animación) |

---

## Notas técnicas

- `lastCreatedNodeId` se resetea automáticamente tras 500ms vía `setTimeout` en `FileList`
- La animación pop-in usa `cubic-bezier(0.34, 1.56, 0.64, 1)` para efecto elástico
- `Ctrl+Space` usa `e.code === 'Space'` con `e.ctrlKey` para compatibilidad entre navegadores
- Los botones New Folder/File reutilizan el sistema de ventanas `createItem` existente
