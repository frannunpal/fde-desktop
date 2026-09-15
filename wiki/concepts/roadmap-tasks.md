---
title: FDE Desktop Roadmap — Tasks & Delegation
created: 2026-06-29
updated: 2026-09-10
type: concept
tags: [roadmap, planning, tasks, delegation]
---

# FDE Desktop — Roadmap Desglosado en Tareas

## Estado Actual (Junio 2026)

- v0.5.0 | 96 páginas wiki | 2 paquetes monorepo
- Migración activa a Three.js R3F (Jul 2026)
- Testing: unit (Vitest), visual (Playwright), E2E, integración, a11y, Docker
- Steam: NO integrado aún
- Deploy: Docker funcional, Tauri funcional, web (Vite) funcional
- Fase 2 iniciada (2026-09-10): F2.1, F2.5, F2.6 y F2.19 completadas

## Fase 1: Fundación Sólida (Julio - Agosto 2026)

Objetivo: Terminar la migración Three.js R3F y estabilizar el core.

### Tareas

| ID | Tarea | Owner | Est | Prioridad | Dependencias |
|----|-------|-------|-----|-----------|--------------|
| F1.1 | Completar migración Three.js R3F en Cities | Fran | 🔴 | P0 | — |
| F1.2 | Migrar scanner effect a Three.js ShaderMaterial | Fran | 🔴 | P0 | F1.1 |
| F1.3 | Migrar lighting system (PCSS shadows) a Three.js | Fran | 🟡 | P0 | F1.1 |
| F1.4 | Test coverage ≥80% en packages/cities | Founding Eng | ⚪ | P1 | F1.1 |
| F1.5 | Audit de rendimiento: profiler, frame budget | Founding Eng | ⚪ | P1 | F1.1 |
| F1.6 | CSS Effects Overlay refactor (Mantine → deck.gl widget) | Founding Eng | ⚪ | P2 | — |
| F1.7 | Migrar BuildingFilterControl de IControl a JSX overlay | Fran | 🟡 | P2 | — |
| F1.8 | Documentar nueva arquitectura Three.js en wiki | Fran | 🟡 | P0 | F1.1 |
| F1.9 | Limpiar dependencias obsoletas de deck.gl en Cities | Founding Eng | ⚪ | P2 | F1.1 |

### 🟢 Quick Wins (1-3h cada una, ideal para onboarding)

| ID | Tarea | Horas |
|----|-------|-------|
| QW1 | Añadir tests para `useScannerTime` hook | 1h |
| QW2 | Añadir tests para `ProcessingQueue` singleton | 1.5h |
| QW3 | Arreglar typos en wiki (hay 96 páginas) | 2h |
| QW4 | Actualizar `SCHEMA.md` con nuevos tags Three.js | 0.5h |
| QW5 | Añadir test visual para cursor styles en ventanas | 1h |
| QW6 | Migrar un icono suelto a `useFcIcon` | 0.5h |

## Fase 2: Features Core (Septiembre - Octubre 2026)

Objetivo: Pulir la experiencia de escritorio y expandir ciudades.

### Desktop Core

| ID | Tarea | Owner | Est | Prioridad |
|----|-------|-------|-----|-----------|
| F2.1 | Multi-window snapping (aero snap) | Founding Eng | 🟢 | P1 |
| F2.2 | Virtual desktops (espacios de trabajo) | Founding Eng | ⚪ | P2 |
| F2.3 | Drag & drop entre ventanas | Founding Eng | ⚪ | P2 |
| F2.4 | Animaciones de ventana (minimize, maximize, close) | Founding Eng | ⚪ | P2 |
| F2.5 | System tray / notification center | Founding Eng | 🟢 | P2 |
| F2.6 | Live wallpapers (WebGL shader backgrounds) | Fran | 🟢 | P2 |
| F2.7 | Widget system (reloj, clima, notas sticky) | Founding Eng | ⚪ | P3 |
| F2.8 | Mejorar accesibilidad (keyboard nav, screen reader) | Founding Eng | ⚪ | P1 |

### Cities 3D

| ID | Tarea | Owner | Est | Prioridad |
|----|-------|-------|-----|-----------|
| F2.9 | LOD system (3 niveles: high/medium/low poly) | Fran | ⚪ | P1 |
| F2.10 | Instanced rendering para edificios repetidos | Fran | ⚪ | P1 |
| F2.11 | Vegetación procedural (árboles, parques) | Founding Eng | ⚪ | P1 |
| F2.12 | Agua con reflejos (SSR o cubemap) | Fran | ⚪ | P2 |
| F2.13 | Tráfico procedural (coches en calles) | Founding Eng | ⚪ | P2 |
| F2.14 | Ciclo día/noche con skybox dinámico | Fran | 🟡 | P1 |
| F2.15 | Weather system (lluvia, niebla volumétrica) | Founding Eng | ⚪ | P3 |
| F2.16 | Exportación de ciudades (glTF, USDZ) | Founding Eng | ⚪ | P3 |

### Apps

| ID | Tarea | Owner | Est | Prioridad |
|----|-------|-------|-----|-----------|
| F2.17 | Terminal: soporte para comandos locales (no solo Docker) | Founding Eng | ⚪ | P2 |
| F2.18 | Settings App: reorganizar con tabs consistentes | Founding Eng | ⚪ | P2 |
| F2.19 | Files App: vista en grid + thumbnails | Founding Eng | 🟢 | P2 |
| F2.20 | Image Viewer: zoom con wheel + pan | Founding Eng | ⚪ | P2 |
| F2.21 | Notepad: autosave + version history | Founding Eng | ⚪ | P3 |
| F2.22 | App Store interno para custom apps | Founding Eng | ⚪ | P3 |

## Fase 3: Steam Readiness (Noviembre - Diciembre 2026)

Objetivo: Preparar el producto para Early Access en Steam.

| ID | Tarea | Owner | Est | Prioridad |
|----|-------|-------|-----|-----------|
| F3.1 | Integrar Steamworks SDK | Founding Eng | ⚪ | P0 |
| F3.2 | Steam Achievements | Founding Eng | ⚪ | P1 |
| F3.3 | Steam Cloud Saves | Founding Eng | ⚪ | P1 |
| F3.4 | Steam Workshop (custom apps/themes) | Founding Eng | ⚪ | P3 |
| F3.5 | Build pipeline para Steam (Tauri + Steamworks) | Founding Eng | ⚪ | P0 |
| F3.6 | Splash screen + intro | Founding Eng | ⚪ | P2 |
| F3.7 | Settings: keybindings configurables | Founding Eng | ⚪ | P1 |
| F3.8 | Save/Load del estado completo del desktop | Founding Eng | ⚪ | P1 |
| F3.9 | Tutorial interactivo (primeros pasos) | Fran | ⚪ | P2 |
| F3.10 | Localización completa (ES, EN, FR, DE, JP) | Founding Eng | ⚪ | P1 |

### Performance Targets para Steam

| Métrica | Target | Actual |
|---------|--------|--------|
| FPS sostenido (Cities 3D) | 60fps en mid-range GPU | ? |
| Tiempo de arranque | < 3 segundos | ? |
| Memoria máxima | < 2GB | ? |
| Tamaño de descarga | < 500MB | ? |
| Build time | < 5 min | ? |

## Fase 4: Early Access & Beyond (2027)

| ID | Tarea | Owner | Est | Prioridad |
|----|-------|-------|-----|-----------|
| F4.1 | Multiplayer/colaborativo (WebSocket) | Founding Eng | ⚪ | P3 |
| F4.2 | Modding API pública | Founding Eng | ⚪ | P2 |
| F4.3 | Market de assets (building styles, themes) | Founding Eng | ⚪ | P3 |
| F4.4 | Mobile companion app | Founding Eng | ⚪ | P4 |
| F4.5 | VR mode (WebXR) | Fran | ⚪ | P4 |

## Tech Debt & Infraestructura (Continuo)

| ID | Tarea | Prioridad |
|----|-------|-----------|
| TD1 | Migrar ESLint a flat config | P2 |
| TD2 | Unificar versiones de TypeScript entre packages | P2 |
| TD3 | Storybook para componentes core | P1 |
| TD4 | E2E tests para flows críticos (abrir app, cerrar, guardar) | P1 |
| TD5 | Bundle size budget + CI enforcement | P2 |
| TD6 | Dependency audit (vulnerabilidades, licencias) | P1 |
| TD7 | CHANGELOG automatizado (conventional commits) | P2 |
| TD8 | ✅ Migración al builder nativo Tauri (hecho: `getRuntime()` retorna `'tauri'`, helper `isTauri()`) | P2 |

## Cómo Usar Este Roadmap

1. **Cada lunes:** Revisar tareas en progreso, desbloquear dependencias
2. **Cada viernes:** Demo de lo completado, actualizar estados
3. **Milestones:** Al completar cada fase, celebrar y re-evaluar prioridades
4. **Nuevas tareas:** Se añaden al backlog, no interrumpen el sprint actual

### Leyenda de Estados

- 🔴 En progreso
- 🟡 Bloqueado
- ⚪ No empezado
- 🟢 Completado

---

*CEO (Fran) revisa prioridades cada 2 semanas. Founding Engineer puede proponer cambios con justificación.*
