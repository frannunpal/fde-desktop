---
title: Wiki Quartz Implementation Plan
created: 2026-04-24
updated: 2026-04-24
type: plan
tags: [wiki, quartz, implementation, plan]
sources: [raw/../docs/plans/wiki-quartz-implementation.md]
---

# WikiApp con Quartz 4 - Plan de Implementación

![Quartz Architecture](../../assets/quartz-architecture.svg)

> **Para Hermes:** Usar subagent-driven-development para ejecutar task-by-task.

**Goal:** Integrar el wiki de Obsidian en fde-desktop como una app con graph view, backlinks y búsqueda, usando Quartz 4 como generador estático.

**Architecture:** Quartz 4 genera HTML estático desde markdown → Vite lo sirve como `/wiki/` → WikiApp lo muestra en iframe → Dark mode sincronizado via postMessage.

**Tech Stack:** Quartz 4, iframe, postMessage, React, Mantine

**Tiempo estimado:** 3-4 horas

---

## Diagrama de Arquitectura

```
wiki/                           ← Contenido markdown (51 páginas)
    ↓ symlink
quartz/content/                 ← Quartz lee desde aquí
    ↓ npx quartz build
quartz/public/                   ← HTML estático generado
    ↓ vite-plugin-static-copy
dist/wiki/                       ← Servido como /wiki/

packages/core/src/components/Apps/WikiApp/
├── WikiApp.tsx                  ← iframe + postMessage
└── WikiApp.module.css           ← Estilos full-screen

src/Presentation/Components/Window/AppRegistry.tsx
└── wiki: {...}                  ← Registro de la app
```

---

## Prerequisitos

- [x] Node v22+ (tienes v24.14.0)
- [x] Bun como package manager
- [x] Wiki contenido en `wiki/` (51 páginas)

---

## Task 1: Instalar Quartz 4 en el proyecto

**Objective:** Crear directorio Quartz con configuración base

**Files:**
- Create: `quartz/` directory
- Create: `quartz/package.json`
- Create: `quartz.config.ts`
- Create: `quartz.layout.ts`

**Step 1: Crear estructura**

```bash
cd /home/francisque/repos/fde-desktop
mkdir -p quartz
```

**Step 2: Inicializar Quartz**

```bash
cd quartz
npx quartz create
```

Esto guiará interactivamente. Seleccionar:
- "Empty Quartz" (ya tenemos contenido)
- Confirm defaults

**Step 3: Symlink al contenido wiki**

```bash
# Eliminar content default de Quartz
rm -rf quartz/content
# Crear symlink al wiki existente
ln -s ../wiki quartz/content
```

**Step 4: Verificar estructura**

```bash
ls -la quartz/content
# Debe mostrar el contenido del wiki
```

---

## Task 2: Configurar quartz.config.ts

**Objective:** Configurar Quartz para generar HTML con tema custom

**Files:**
- Modify: `quartz/quartz.config.ts`

Ver el documento original para la configuración completa del tema y plugins.

---

## Task 3: Configurar quartz.layout.ts

**Objective:** Layout simple sin elementos extras (navbar, footer, explorer)

**Files:**
- Modify: `quartz/quartz.layout.ts`

---

## Task 4: Script postMessage para dark mode sync

**Objective:** Escuchar mensajes de postMessage del parent y cambiar tema

**Files:**
- Create: `quartz/quartz/components/scripts/themeSync.inline.ts`

---

## Task 5: Crear WikiApp.tsx

**Objective:** Componente iframe que carga el wiki y sincroniza tema

**Files:**
- Create: `packages/core/src/components/Apps/WikiApp/WikiApp.tsx`
- Create: `packages/core/src/components/Apps/WikiApp/WikiApp.module.css`
- Create: `packages/core/src/components/Apps/WikiApp/index.ts`

---

## Task 6: Registrar WikiApp en exports

**Objective:** Exportar WikiApp desde el paquete core

**Files:**
- Modify: `packages/core/src/components/Apps/index.ts`

---

## Task 7: Registrar WikiApp en AppRegistry

**Objective:** Añadir WikiApp al registro de apps del host

**Files:**
- Modify: `src/Presentation/Components/Window/AppRegistry.tsx`

---

## Task 8: Configurar Vite para servir Wiki

**Objective:** Copiar el build de Quartz al output de Vite

**Files:**
- Modify: `vite.config.ts` (o el archivo de config principal)
- Create: `scripts/build-wiki.ts` (script de build)

---

## Task 9: Verificación

**Objective:** Verificar que todo funciona end-to-end

**Step 1: Build del wiki**

```bash
cd /home/francisque/repos/fde-desktop
bun run build:wiki
```

**Step 2: Preview del wiki standalone**

```bash
cd quartz && npx quartz build --serve
# Debe mostrar el wiki en http://localhost:8080
```

**Step 3: Build de la app**

```bash
bun run build
```

**Step 4: Verificar iframe**

```bash
bun run preview
# Abrir app, lanzar Wiki desde launcher
# Verificar que carga y el tema sincroniza
```

**Step 5: Test dark mode sync**

1. Abrir Wiki app
2. Cambiar tema del desktop (Settings → Theme)
3. Verificar que el wiki cambia de tema instantáneamente