# NPM Bugfix Log

Registro de problemas encontrados durante la validación de `@fde-desktop/fde-core` en la app `ferre-fran`.

---

## Formato de Entrada

````markdown
## Bug: [Título descriptivo]

- **Fecha**: YYYY-MM-DD
- **Archivo**: ruta/al/archivo.ts
- **Export afectado**: `nombreExport`
- **Versión**: @fde-desktop/fde-core@X.Y.Z
- **Error**: ```
  Mensaje de error exacto
````

- **Pasos para reproducir**:
  1. Paso 1
  2. Paso 2
- **Causa raíz**: [Descripción de la causa]
- **Solución propuesta**: [Código o descripción]
- **Estado**: [ ] Pendiente / [x] Resuelto

````

---

## Bugs

### Bug 1: Librería usa require() en ESM

- **Fecha**: 2026-04-02
- **Archivo**: `packages/core/dist/index.js`
- **Export afectado**: Todos los exports
- **Versión**: @fde-desktop/fde-core@0.3.7
- **Error**: ```
  Error: Calling `require` for "react" in an environment that doesn't expose the `require` function.
  See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.
````

- **Pasos para reproducir**:
  1. `bun add @fde-desktop/fde-core`
  2. Importar cualquier export: `import { FilesApp } from '@fde-desktop/fde-core'`
  3. Ejecutar `vitest run`
  4. Error: la librería intenta usar `require('react')` en ESM
- **Causa raíz**: El bundle de `dist/index.js` es CJS pero Vitest usa ESM. La librería no declara correctamente los exports condicionales para ESM/CJS.
- **Solución propuesta**:
  1. Añadir `module` field en `package.json` apuntando a ESM bundle
  2. Crear bundle ESM separado (`dist/index.mjs`)
  3. O añadir `exports` condition en package.json:
     ```json
     {
       "exports": {
         ".": {
           "import": "./dist/index.mjs",
           "require": "./dist/index.js",
           "types": "./dist/index.d.ts"
         }
       }
     }
     ```
- **Estado**: [ ] Pendiente

### Bug 2: Vitest intenta cargar tests de Playwright

- **Fecha**: 2026-04-02
- **Archivo**: `vitest.config.ts`
- **Error**: ```
  Error: Playwright Test did not expect test.describe() to be called here.

  ```

  ```

- **Pasos para reproducir**:
  1. Crear tests en `tests/e2e/*.spec.ts` con sintaxis Playwright
  2. Ejecutar `vitest run`
  3. Vitest intenta cargar los archivos de Playwright como tests de Vitest
- **Causa raíz**: `vitest.config.ts` incluye todos los archivos en `tests/` por defecto
- **Solución propuesta**: Excluir `tests/e2e/` de Vitest config
  ```typescript
  test: {
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
  }
  ```
- **Estado**: [ ] Pendiente - Solución en ferre-fran, pendiente confirmación

---

## Mejoras Sugeridas

> Durante la validación pueden surgir mejoras no-críticas. Documentar aquí.

| #   | Mejora | Prioridad | Estado |
| --- | ------ | --------- | ------ |
| 1   |        |           |        |

---

## Plan Detallado: Migrar de Vite a tsup

Debemos ejecutar cada tarea y parar entre fases a que el usuario de feedback.

Cada fase se dará por finalizada cuando los tests (si los hay funcionen y los docs estén actualizados)

siempre, siempre, siempre, usar las reglas definidas en /home/francisque/Nextcloud/Gepeto/programming_rules.md

marca las tareas como realizadas en este archivo cuando estén hechas

### ⚠️ REGLAS OBLIGATORIAS (programming_rules.md)

1. **Definition of Done por fase**: Cada fase debe cumplir:
   - `bun run typecheck` pasa sin errores
   - `bun run lint` pasa (buscar `@typescript-eslint/no-unused-vars`)
   - Tests unitarios pasan con cobertura >80%
   - Patrón AAA en todos los tests
   - Docs actualizados (si hay cambios de API)
   - Tests visuales (Playwright screenshots) si hay cambios de UI/API

2. **DRY**: Verificar hooks/utilidades existentes ANTES de crear nuevos:
   - `useApplyFont`, `useSystemTheme`, `themeColors.ts`
   - Consultar `docs/hooks.md` para hooks disponibles

3. **Patrón AAA obligatorio en tests**:

   ```typescript
   // Arrange: preparar datos y mocks
   // Act: ejecutar la función/componente
   // Assert: verificar resultados
   ```

4. **Versionado Semántico**:
   - Patch (0.3.x): Bugfixes solo
   - Minor (0.4.0): Nuevas features (componentes移动)

5. **Checkpoints de feedback**: PARAR después de cada fase y esperar confirmación del usuario

6. **No commits sin `/yolo`**: Solo commitear si el usuario lo autoriza

### Dependencias entre Fases

| Fase | Depende de | Puede ejecutar en paralelo |
| ---- | ---------- | -------------------------- |
| 1    | -          | Sí                         |
| 2    | 1          | No                         |
| 3    | 2          | No                         |
| 4    | 3          | No                         |
| 5    | 4          | No                         |
| 6    | 5          | No                         |
| 7    | 6          | No                         |
| 8    | 7          | No                         |
| 9    | 8          | No                         |
| 10   | 9          | No                         |
| 11   | 10         | No                         |
| 12   | 11         | No                         |
| 13   | 12         | No                         |
| 14   | 13         | No                         |
| 15   | 14         | No                         |
| 16   | 15         | No                         |
| 17   | 16         | No                         |
| 18   | 17         | No                         |
| 19   | 18         | No                         |
| 20   | 19         | No                         |
| 21   | 20         | No                         |

**Nota**: Todas las fases son secuenciales. Ejecutar una por una y parar para feedback.

---

### Fase 1: Preparación del Entorno

#### 1.1 Verificar dependencias actuales

- [x] Verificar que `tsup` existe en npm y su versión estable (v8.5.1)
- [x] Verificar compatibilidad de `tsup` con las dependencias actuales del paquete
- [x] Verificar que `vite-plugin-dts` no es necesario (tsup tiene dts integrado)

#### 1.2 Backup del estado actual

- [x] Verificar que no hay cambios pendientes en `packages/core/`
- [x] Anotar versión actual: `@fde-desktop/fde-core@0.3.5`

---

### Fase 2: Instalación de tsup

#### 2.1 Añadir tsup como dependencia

- [x] Añadir `tsup` a `devDependencies` en `packages/core/package.json`:
  ```json
  "devDependencies": {
    "tsup": "^8.5.1"
  }
  ```

#### 2.2 Verificar instalación

- [x] Ejecutar `cd packages/core && bun install`
- [x] Verificar que `tsup` está instalado: `bun pm ls | grep tsup`

---

### Fase 3: Crear Configuración tsup

#### 3.1 Crear archivo `packages/core/tsup.config.ts`

- [x] Crear archivo con configuración ESM + CJS:

  ```typescript
  import { defineConfig } from 'tsup';

  export default defineConfig({
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    dts: true,
    splitting: false,
    sourcemap: false,
    clean: true,
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    minify: false,
    treeshake: true,
  });
  ```

#### 3.2 Verificar que el config es válido

- [x] Ejecutar `cd packages/core && bunx tsup --help` (verificar que reconoce el config)

---

### Fase 4: Actualizar package.json

#### 4.1 Actualizar scripts

- [x] Cambiar `build` de `vite build` a `tsup`:
  ```json
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "prepublishOnly": "bun run build && bun run test"
  }
  ```

#### 4.2 Actualizar exports

- [x] Actualizar campo `exports` para soportar ESM y CJS:
  ```json
  {
    "exports": {
      ".": {
        "import": {
          "types": "./dist/index.d.ts",
          "default": "./dist/index.js"
        },
        "require": {
          "types": "./dist/index.d.cts",
          "default": "./dist/index.cjs"
        }
      },
      "./style.css": "./dist/style.css"
    }
  }
  ```

#### 4.3 Actualizar main y module

- [x] Actualizar puntos de entrada:
  ```json
  {
    "main": "./dist/index.cjs",
    "module": "./dist/index.js",
    "types": "./dist/index.d.ts"
  }
  ```

#### 4.4 Eliminar dependencias innecesarias

- [x] Eliminar `vite` de `devDependencies` (ya no se usa para build)
- [x] Eliminar `@vitejs/plugin-react` de `devDependencies`
- [x] Eliminar `vite-plugin-dts` de `devDependencies`

#### 4.5 Añadir dependencias necesarias

- [x] Verificar que `esbuild` está disponible (tsup lo usa internamente)
- [x] Verificar que `typescript` está en `devDependencies`

---

### Fase 5: Eliminar Config Obsoleto

#### 5.1 Eliminar vite.config.ts

- [x] Eliminar archivo `packages/core/vite.config.ts`
- [x] Verificar que NO se usa en otros scripts del package.json

#### 5.2 Verificar que vitest.config.ts permanece

- [x] Confirmar que `packages/core/vitest.config.ts` existe (tests de la librería)
- [x] Confirmar que NO referencia a `vite.config.ts`

---

### Fase 6: Build y Verificación

#### 6.1 Ejecutar build

- [x] Ejecutar `cd packages/core && bun run build`
- [x] Verificar que el build termina SIN errores
- [x] Verificar que se generan archivos en `dist/`:
  - `dist/index.js` (ESM)
  - `dist/index.cjs` (CJS)
  - `dist/index.d.ts` (tipos ESM)
  - `dist/index.d.cts` (tipos CJS)

#### 6.2 Verificar ausencia de polyfill require

- [x] Ejecutar `head -20 dist/index.js`
- [x] Verificar que NO aparece `rolldown/runtime`
- [x] Verificar que NO aparece `require` (excepto en strings/comentarios)
- [ ] Ejecutar `grep -n "require(" dist/index.js`
- [ ] Verificar que NO hay llamadas a `require()`

#### 6.3 Verificar imports ESM

- [x] Ejecutar `head -10 dist/index.js`
- [x] Verificar que los imports son ESM nativos:
  ```javascript
  import * as React from 'react';
  import { useState } from 'react';
  // ✅ Correcto
  ```
- [x] Verificar que NO hay require dinámico:
  ```javascript
  // ❌ Incorrecto (no debe aparecer)
  var require_ = /* @__PURE__ */ ...
  ```

---

### Fase 7: Tests del Paquete

#### 7.1 Ejecutar tests locales

- [x] Ejecutar `cd packages/core && bun run test`
- [x] Verificar que TODOS los tests pasan (41 tests)
- [x] Verificar que NO hay errores de importación

#### 7.2 Verificar tipos

- [x] Ejecutar `cd packages/core && bun run typecheck`
- [x] Verificar que NO hay errores de tipos
- [x] Verificar que `dist/index.d.ts` tiene los tipos correctos

---

### Fase 8: Test Local en ferre-fran (sin publicar)

#### 8.1 Link local

- [x] En `packages/core/`, ejecutar `bun link`
- [x] En `ferre-fran/`, ejecutar `bun link @fde-desktop/fde-core`

#### 8.2 Probar en ferre-fran

- [x] Ejecutar `cd ferre-fran && bun run typecheck`
- [x] Verificar que NO hay errores de tipos
- [x] Inicializado ferre-fran con configuración mínima para validación

#### 8.3 Ejecutar tests de ferre-fran

- [x] Ejecutar `cd ferre-fran && bun run test`
- [x] Verificar que los tests unitarios pasan (4 tests)
- [x] Verificar que NO hay errores de `require`

---

### Fase 9: Publicación

#### 9.1 Preparar commit

- [ ] Verificar que todos los cambios están en staging
- [ ] Crear commit con mensaje:

  ```
  fix(core): replace vite build with tsup to remove rolldown require polyfill

  - Replace Vite lib mode with tsup for clean ESM/CJS output
  - Add tsup.config.ts with ESM + CJS support
  - Update package.json exports for dual format
  - Remove vite.config.ts (no longer needed)
  - Remove vite, @vitejs/plugin-react, vite-plugin-dts from devDependencies

  Fixes NPM_BUGFIX Bug 1
  ```

#### 9.2 Push a GitHub

- [ ] Ejecutar `git push origin <branch>`
- [ ] Verificar que GitHub CI pasa

#### 9.3 Publicación automática

- [ ] Verificar que GitHub pipeline ejecuta `publish:npm`
- [ ] Verificar que la versión se bump automáticamente
- [ ] Verificar que se publica en npm como `@fde-desktop/fde-core@0.3.8`

---

### Fase 10: Validación Post-Publicación

#### 10.1 Actualizar ferre-fran

- [ ] Ejecutar `cd ferre-fran && bun add @fde-desktop/fde-core@latest`
- [ ] Verificar que instala versión `0.3.8` o superior

#### 10.2 Tests finales

- [ ] Ejecutar `cd ferre-fran && bun run typecheck`
- [ ] Ejecutar `cd ferre-fran && bun run test`
- [ ] Ejecutar `cd ferre-fran && bun run dev`
- [ ] Verificar en browser:
  - [ ] Sin errores de `require`
  - [ ] Desktop carga correctamente
  - [ ] Apps funcionan (Files, Settings, Notepad, Calendar)

#### 10.3 Tests E2E

- [ ] Ejecutar `cd ferre-fran && bun run test:e2e`
- [ ] Verificar que todos los tests E2E pasan

#### 10.4 Tests Visual

- [ ] Ejecutar `cd ferre-fran && bun run test:visual --update-snapshots`
- [ ] Verificar que se generan screenshots

---

### Fase 11: Documentación

#### 11.1 Actualizar NPM_BUGFIX.md

- [ ] Marcar Bug 1 como `[x] Resuelto`
- [ ] Añadir detalles de la solución implementada
- [ ] Documentar pasos seguidos

#### 11.2 Actualizar CHANGELOG

- [ ] Crear/añadir entrada en `CHANGELOG.md`:

  ```markdown
  ## [0.3.8] - 2026-04-02

  ### Fixed

  - Replaced Vite build with tsup to remove Rolldown require polyfill
  - Fixed ESM bundle causing "Calling `require` for react" error
  - Package now builds clean ESM + CJS without polyfills

  ### Changed

  - Build system migrated from Vite (Rolldown) to tsup
  - Updated exports in package.json for dual ESM/CJS support
  ```

#### 11.3 Actualizar ACTION_PLAN.md

- [ ] Marcar checkpoints de Fase 1-11 como completados
- [ ] Actualizar estado de bugs encontrados

#### 11.4 Actualizar DOCS

- [ ] Actualizar @docs/ con todas las técnicas ejemplos de código, etc, que un usuario necesitaría para poder usar la librería

---

### Fallback Plan

#### Si tsup falla

- [ ] **Opción alternativa:** Usar Rollup directamente con config ESM-only

  ```typescript
  // rollup.config.ts
  export default {
    input: 'src/index.ts',
    output: {
      file: 'dist/index.js',
      format: 'esm',
      sourcemap: false,
    },
    external: ['react', 'react-dom'],
    plugins: [typescript()],
  };
  ```

- [ ] **Opción 2:** Usar Vite 7 en lugar de Vite 8 (sin Rolldown)
  ```json
  "devDependencies": {
    "vite": "^7.0.0"
  }
  ```

---

## Archivos a Modificar/Crear/Eliminar

| Archivo                          | Acción      | Descripción                    | Estado        |
| -------------------------------- | ----------- | ------------------------------ | ------------- |
| `packages/core/tsup.config.ts`   | CREAR       | Config de build tsup           | ✅ Creado     |
| `packages/core/package.json`     | MODIFICAR   | Scripts, exports, dependencies | ✅ Modificado |
| `packages/core/vite.config.ts`   | ELIMINAR    | Reemplazado por tsup           | ✅ Eliminado  |
| `packages/core/vitest.config.ts` | SIN CAMBIOS | Se mantiene                    | ✅ Confirmado |
| `packages/core/dist/*`           | REGENERAR   | Output del build               | ✅ Regenerado |
| `NPM_BUGFIX.md`                  | MODIFICAR   | Marcar bug como resuelto       | Pendiente     |
| `CHANGELOG.md`                   | MODIFICAR   | Añadir entrada de versión      | Pendiente     |
| `ferre-fran/package.json`        | MODIFICAR   | Update a versión nueva         | Pendiente     |

---

## Checklist Resumen

### Pre-build

- [x] tsup instalado
- [x] tsup.config.ts creado
- [x] package.json actualizado
- [x] vite.config.ts eliminado

### Build

- [x] Build ejecutado sin errores
- [x] ESM bundle sin polyfill require
- [x] CJS bundle generado
- [x] Tipos generados (.d.ts, .d.cts)

### Tests

- [x] Tests del paquete pasan
- [x] typecheck pasa
- [x] Link local funciona
- [x] ferre-fran carga sin errores
- [x] ferre-fran tests pasan

### Publicación

- [ ] Commit creado
- [ ] Push a GitHub
- [ ] CI pasa
- [ ] npm publish ejecutado
- [ ] Versión 0.3.8 publicada

### Validación

- [ ] ferre-fran actualizado a 0.3.8
- [ ] typecheck pasa
- [ ] tests pasan
- [ ] dev server funciona
- [ ] browser sin errores
- [ ] E2E tests pasan
- [ ] Visual tests pasan

### Documentación

- [ ] NPM_BUGFIX.md actualizado
- [ ] CHANGELOG.md actualizado
- [ ] ACTION_PLAN.md actualizado
- [ ] @docs/npm/ actualizado con ejemplos de uso

---

## Plan: Componentes Preconfigurados + Refactor Fuente Única (v0.4.0)

### Resumen

Mover los componentes `Window`, `Taskbar`, y `Desktop` desde `src/Presentation/Components/` a `packages/core/src/components/` para tener una única fuente de verdad. Añadir sistema de theming y `FdeProvider` para mejorar la DX.

### Decisiones tomadas

| Aspecto      | Decisión                                  |
| ------------ | ----------------------------------------- |
| Theming      | Opción C: ThemeProvider + props con merge |
| Iconos       | Props directas (iconComponent, iconUrl)   |
| CSS          | Mantine/core styles (bundled)             |
| Dependencias | Peer: react-rnd, framer-motion, mantine   |
| Versión      | 0.4.0                                     |
| Refactor     | Mover componentes y actualizar imports    |
| Storybook    | Mantener en main repo para GitHub Pages   |

---

## Fase 12: Preparación del Theme

### 12.1 Crear estructura de Theme

- [ ] Crear `packages/core/src/components/Theme/defaultTheme.ts` con configuración por defecto:
  - Colores (primary, secondary, etc.)
  - Taskbar (height, position, background)
  - Window (borderRadius, shadows, headerHeight)
  - Desktop (background)

- [ ] Crear `packages/core/src/components/Theme/ThemeProvider.tsx`:
  - Context para theme
  - Merge de theme personalizado con defaults
  - Hook `useTheme()`

- [ ] Crear `packages/core/src/components/Theme/ThemeProvider.test.tsx`:
  - Test de merge de themes
  - Test de valores por defecto
  - Test de uso de hook

- [ ] Crear `packages/core/src/components/Theme/index.ts` (barrel export)

### 12.2 Crear FdeProvider

- [ ] Crear `packages/core/src/components/FdeProvider/FdeProvider.tsx`:
  - Inicialización de `fileSystem`
  - Integration con `ThemeProvider`
  - Props: `children`, `fallback`, `onError`, `theme`
  - Hook `useFdeContext()`

- [ ] Crear `packages/core/src/components/FdeProvider/FdeProvider.test.tsx`:
  - Test de inicialización exitosa
  - Test de estado de loading
  - Test de manejo de errores

- [ ] Crear `packages/core/src/components/FdeProvider/index.ts` (barrel export)

---

## Fase 13: Mover Window

### 13.1 Copiar archivos

- [ ] Copiar `src/Presentation/Components/Window/Window.tsx` → `packages/core/src/components/Window/Window.tsx`
- [ ] Copiar `src/Presentation/Components/Window/Window.module.css` → `packages/core/src/components/Window/Window.module.css`
- [ ] Copiar `src/Presentation/Components/Window/Window.test.tsx` → `packages/core/src/components/Window/Window.test.tsx`
- [ ] Copiar archivos de soporte:
  - `AppReadyContext.tsx`
  - `useAppReady.ts`
  - `helperRegistry.ts`
  - `AppRegistry.tsx`
  - `DynamicMenuBarRenderer.tsx`

### 13.2 Actualizar imports

- [ ] Cambiar imports de `@presentation/` a relativos o exports de `@fde-desktop/fde-core`
- [ ] Actualizar imports de `@shared/` a relativos desde `packages/core/src/`
- [ ] Verificar que todos los imports apuntan a ubicaciones correctas

### 13.3 Añadir theme support

- [ ] Modificar `Window.tsx` para usar `useTheme()`:
  - Aplicar `theme.window.borderRadius`
  - Aplicar `theme.window.shadows`
  - Aplicar `theme.window.headerHeight`

### 13.4 Props personalizables

- [ ] Añadir props opcionales:
  - `iconComponent?: React.ComponentType<IconProps>` - Para iconos personalizados
  - `iconUrl?: string` - URL de icono
  - `className?: string` - Para estilos personalizados
  - `style?: React.CSSProperties` - Para overrides

### 13.5 Crear barrel export

- [ ] Crear `packages/core/src/components/Window/index.ts`:
  ```typescript
  export { default as Window } from './Window';
  export type { WindowProps } from './Window';
  ```

### 13.6 Tests

- [ ] Verificar que `Window.test.tsx` pasa en packages/core
- [ ] Añadir tests de theme
- [ ] Añadir tests de props personalizadas

---

## Fase 14: Mover Taskbar

### 14.1 Copiar archivos

- [ ] Copiar `src/Presentation/Components/Taskbar/Taskbar.tsx` → `packages/core/src/components/Taskbar/Taskbar.tsx`
- [ ] Copiar `src/Presentation/Components/Taskbar/Taskbar.module.css` → `packages/core/src/components/Taskbar/Taskbar.module.css`
- [ ] Copiar `src/Presentation/Components/Taskbar/Taskbar.test.tsx` → `packages/core/src/components/Taskbar/Taskbar.test.tsx`
- [ ] Copiar `LanguageSelector.tsx`
- [ ] DEJAR `Taskbar.stories.tsx` en main repo para GitHub Pages

### 14.2 Actualizar imports

- [ ] Cambiar imports de `@presentation/` a relativos
- [ ] Actualizar imports de stores y hooks

### 14.3 Añadir theme support

- [ ] Modificar `Taskbar.tsx` para usar `useTheme()`:
  - Aplicar `theme.taskbar.height`
  - Aplicar `theme.taskbar.background`

### 14.4 Props personalizables

- [ ] Añadir props opcionales:
  - `apps?: AppEntry[]` - Apps a mostrar (default: CORE_APPS)
  - `position?: 'bottom' | 'top'`
  - `onOpenApp?: (appId: string) => void`
  - `className?: string`

### 14.5 Crear barrel export

- [ ] Crear `packages/core/src/components/Taskbar/index.ts`

### 14.6 Tests

- [ ] Verificar que tests pasan
- [ ] Añadir tests de theme

---

## Fase 15: Mover DesktopArea → Desktop

### 15.1 Copiar archivos

- [ ] Copiar `src/Presentation/Components/DesktopArea/DesktopArea.tsx` → `packages/core/src/components/Desktop/Desktop.tsx`
- [ ] Copiar `src/Presentation/Components/DesktopArea/DesktopArea.module.css` → `packages/core/src/components/Desktop/Desktop.module.css`
- [ ] Copiar `src/Presentation/Components/DesktopArea/DesktopArea.test.tsx` → `packages/core/src/components/Desktop/Desktop.test.tsx`
- [ ] DEJAR `DesktopArea.stories.tsx` en main repo

### 15.2 Componer componentes

- [ ] Modificar `Desktop.tsx` para componer Window + Taskbar:

  ```typescript
  export function Desktop({
    theme: themeOverride,
    wallpaper,
    apps = CORE_APPS,
    children
  }: DesktopProps) {
    const windows = useDesktopStore(s => s.windows);
    const openApp = useOpenApp();
    const theme = useTheme();

    return (
      <div className={classes.root} style={{...}}>
        {children}
        {windows.map(win => <Window key={win.id} win={win} />)}
        <Taskbar apps={apps} onOpenApp={openApp} />
      </div>
    );
  }
  ```

### 15.3 Props personalizables

- [ ] Añadir props:
  - `theme?: Partial<Theme>` - Theme override
  - `wallpaper?: string` - URL del wallpaper
  - `apps?: AppEntry[]` - Apps disponibles
  - `children?: ReactNode` - Contenido adicional

### 15.4 Crear barrel export

- [ ] Crear `packages/core/src/components/Desktop/index.ts`

### 15.5 Tests

- [ ] Verificar que tests pasan
- [ ] Añadir tests de composición

---

## Fase 16: Mover Shared Components

### 16.1 AppIcon

- [ ] Copiar `src/Presentation/Components/Shared/AppIcon/AppIcon.tsx` → `packages/core/src/components/Shared/AppIcon/`
- [ ] Copiar test

### 16.2 VscIcon

- [ ] Copiar `src/Presentation/Components/Shared/VscIcon/VscIcon.tsx` → `packages/core/src/components/Shared/VscIcon/`
- [ ] Copiar test

### 16.3 AppLoading

- [ ] Copiar `src/Presentation/Components/Shared/AppLoading/AppLoading.tsx` → `packages/core/src/components/Shared/AppLoading/`
- [ ] Copiar test

### 16.4 Crear barrel exports

- [ ] Crear `packages/core/src/components/Shared/index.ts`:
  ```typescript
  export { AppIcon } from './AppIcon';
  export { VscIcon } from './VscIcon';
  export { AppLoading } from './AppLoading';
  ```

---

## Fase 17: Actualizar Exports Principales

### 17.1 Actualizar components/index.ts

- [ ] Actualizar `packages/core/src/components/index.ts`:

  ```typescript
  // Theme
  export { ThemeProvider, useTheme, defaultTheme } from './Theme';
  export type { Theme } from './Theme';

  // Context
  export { FdeProvider, useFdeContext } from './FdeProvider';

  // Components
  export { Window } from './Window';
  export { Taskbar } from './Taskbar';
  export { Desktop } from './Desktop';

  // Shared
  export { AppIcon, VscIcon, AppLoading } from './Shared';
  ```

### 17.2 Actualizar index.ts principal

- [ ] Añadir a `packages/core/src/index.ts`:
  ```typescript
  // Components
  export * from './components';
  ```

### 17.3 Actualizar package.json

- [ ] Añadir peer dependencies:

  ```json
  "peerDependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-rnd": "^10.5.0",
    "framer-motion": "^12.0.0",
    "@mantine/core": "^9.0.0",
    "@mantine/hooks": "^9.0.0"
  }
  ```

- [ ] Añadir bundled CSS:
  ```json
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    },
    "./style.css": "./dist/style.css"
  }
  ```

---

## Fase 18: Actualizar Main Repo

### 18.1 Actualizar imports en main repo

- [ ] Actualizar `src/Presentation/Components/Window/Window.tsx`:

  ```typescript
  // ANTES: Archivo local con implementación
  import Window from './Window';

  // DESPUÉS: Re-export desde librería
  export { Window } from '@fde-desktop/fde-core';
  ```

- [ ] Hacer lo mismo para:
  - `src/Presentation/Components/Taskbar/Taskbar.tsx`
  - `src/Presentation/Components/DesktopArea/DesktopArea.tsx`

### 18.2 Eliminar código duplicado

- [ ] ELIMINAR implementación de los componentes en main repo
- [ ] Dejar SOLO re-exports desde la librería

### 18.3 Actualizar tests de integración

- [ ] Verificar que tests de integración siguen pasando
- [ ] Verificar que tests E2E siguen pasando

### 18.4 Actualizar Storybook

- [ ] Los `.stories.tsx` se mantienen en main repo
- [ ] Actualizar imports en stories para usar componentes de la librería

---

## Fase 19: Tests

### 19.1 Tests unitarios en packages/core

- [ ] `packages/core/src/components/Window/Window.test.tsx` - pasa
- [ ] `packages/core/src/components/Taskbar/Taskbar.test.tsx` - pasa
- [ ] `packages/core/src/components/Desktop/Desktop.test.tsx` - pasa
- [ ] `packages/core/src/components/Theme/ThemeProvider.test.tsx` - pasa
- [ ] `packages/core/src/components/FdeProvider/FdeProvider.test.tsx` - pasa
- [ ] `packages/core/src/components/Shared/AppIcon/AppIcon.test.tsx` - pasa

### 19.2 Tests en main repo

- [ ] Ejecutar `bun run test` en main repo
- [ ] Verificar que tests de integración pasan
- [ ] Verificar que E2E tests pasan

### 19.3 Tests en ferre-fran

- [ ] Actualizar ferre-fran para usar nuevos componentes
- [ ] Ejecutar `bun run test`
- [ ] Ejecutar `bun run test:e2e`
- [ ] Ejecutar `bun run test:visual`

---

## Fase 20: Documentación

### 20.1 Actualizar getting-started.md

- [ ] Añadir sección "Quick Start":

  ```tsx
  import { FdeProvider, Desktop } from '@fde-desktop/fde-core';
  import '@fde-desktop/fde-core/style.css';

  function App() {
    return (
      <FdeProvider>
        <Desktop />
      </FdeProvider>
    );
  }
  ```

- [ ] Añadir sección "Custom Theme":

  ```tsx
  import { FdeProvider, Desktop } from '@fde-desktop/fde-core';

  const customTheme = {
    colors: { primary: '#ff0000' },
    taskbar: { height: 60 },
  };

  function App() {
    return (
      <FdeProvider theme={customTheme}>
        <Desktop />
      </FdeProvider>
    );
  }
  ```

- [ ] Añadir sección "Custom Icons":

  ```tsx
  import { Desktop } from '@fde-desktop/fde-core';
  import MyIcon from './MyIcon';

  const apps = [{ id: 'my-app', iconComponent: MyIcon, name: 'My App' }];

  function App() {
    return <Desktop apps={apps} />;
  }
  ```

### 20.2 Actualizar api-reference.md

- [ ] Documentar `DesktopProps`
- [ ] Documentar `WindowProps`
- [ ] Documentar `TaskbarProps`
- [ ] Documentar `FdeProviderProps`
- [ ] Documentar `ThemeProviderProps`
- [ ] Documentar `Theme` type

### 20.3 Actualizar CHANGELOG.md

- [ ] Añadir entrada para v0.4.0:

  ````markdown
  ## [0.4.0] - 2026-04-03

  ### Added

  - `Desktop` component - preconfigured desktop layout
  - `Window` component - draggable/resizable window with react-rnd
  - `Taskbar` component - app launcher bar with buttons
  - `FdeProvider` - initialization wrapper with theme and file system setup
  - `ThemeProvider` - theming system with defaults
  - `defaultTheme` - default theme configuration
  - Custom icon support via `iconComponent` prop
  - CSS bundled in package (no external styles needed)

  ### Changed

  - Components now exported from `@fde-desktop/fde-core`
  - Moved Window, Taskbar, Desktop from src/Presentation to packages/core
  - Updated peer dependencies: react-rnd, framer-motion, mantine

  ### Migration Guide

  Before:

  ```tsx
  // Users had to create Desktop.tsx manually (~100 lines)
  ```
  ````

  After:

  ```tsx
  import { FdeProvider, Desktop } from '@fde-desktop/fde-core';

  function App() {
    return (
      <FdeProvider>
        <Desktop />
      </FdeProvider>
    );
  }
  ```

  ```

  ```

---

## Fase 21: Validación Final

### 21.1 Validación en main repo

- [ ] `bun run typecheck` - pasa
- [ ] `bun run lint` - pasa
- [ ] `bun run test` - pasa
- [ ] `bun run dev` - funciona
- [ ] `bun run storybook` - funciona en http://localhost:6006
- [ ] Verificar que componentes se renderizan en Storybook

### 21.2 Validación en ferre-fran

- [ ] `bun add @fde-desktop/fde-core@latest`
- [ ] Actualizar `src/App.tsx`:

  ```tsx
  import { FdeProvider, Desktop } from '@fde-desktop/fde-core';
  import '@fde-desktop/fde-core/style.css';

  export default function App() {
    return (
      <FdeProvider>
        <Desktop />
      </FdeProvider>
    );
  }
  ```

- [ ] ELIMINAR `src/components/Desktop.tsx`
- [ ] ELIMINAR `src/components/Window.tsx`
- [ ] ELIMINAR `src/components/Taskbar.tsx`
- [ ] `bun run typecheck` - pasa
- [ ] `bun run test` - pasa
- [ ] `bun run dev` - funciona

### 21.3 Verificar fuente única de verdad

- [ ] Hacer cambio en `packages/core/src/components/Window/Window.tsx`
- [ ] `cd packages/core && bun run build`
- [ ] GitHub CI publica `0.4.1`
- [ ] `cd ferre-fran && bun add @fde-desktop/fde-core@latest`
- [ ] Verificar que el cambio se refleja en ferre-fran
- [ ] Verificar que el cambio también se refleja en main repo

---

## Archivos a Crear/Modificar/Eliminar

| Archivo                                                         | Acción     | Repositorio  |
| --------------------------------------------------------------- | ---------- | ------------ |
| `packages/core/src/components/Theme/defaultTheme.ts`            | CREAR      | fran-desktop |
| `packages/core/src/components/Theme/ThemeProvider.tsx`          | CREAR      | fran-desktop |
| `packages/core/src/components/Theme/ThemeProvider.test.tsx`     | CREAR      | fran-desktop |
| `packages/core/src/components/Theme/index.ts`                   | CREAR      | fran-desktop |
| `packages/core/src/components/FdeProvider/FdeProvider.tsx`      | CREAR      | fran-desktop |
| `packages/core/src/components/FdeProvider/FdeProvider.test.tsx` | CREAR      | fran-desktop |
| `packages/core/src/components/FdeProvider/index.ts`             | CREAR      | fran-desktop |
| `packages/core/src/components/Window/*`                         | MOVER      | fran-desktop |
| `packages/core/src/components/Taskbar/*`                        | MOVER      | fran-desktop |
| `packages/core/src/components/Desktop/*`                        | MOVER      | fran-desktop |
| `packages/core/src/components/Shared/*`                         | MOVER      | fran-desktop |
| `packages/core/src/components/index.ts`                         | MODIFICAR  | fran-desktop |
| `packages/core/src/index.ts`                                    | MODIFICAR  | fran-desktop |
| `packages/core/package.json`                                    | MODIFICAR  | fran-desktop |
| `src/Presentation/Components/Window/Window.tsx`                 | REEMPLAZAR | fran-desktop |
| `src/Presentation/Components/Taskbar/Taskbar.tsx`               | REEMPLAZAR | fran-desktop |
| `src/Presentation/Components/DesktopArea/DesktopArea.tsx`       | REEMPLAZAR | fran-desktop |
| `docs/npm/getting-started.md`                                   | MODIFICAR  | fran-desktop |
| `docs/npm/api-reference.md`                                     | MODIFICAR  | fran-desktop |
| `CHANGELOG.md`                                                  | MODIFICAR  | fran-desktop |
| `ferre-fran/src/App.tsx`                                        | MODIFICAR  | ferre-fran   |
| `ferre-fran/src/components/*`                                   | ELIMINAR   | ferre-fran   |
| `NPM_BUGFIX.md`                                                 | MODIFICAR  | fran-desktop |

---

## Checklist Resumen

### Theme y Provider

- [ ] defaultTheme.ts creado
- [ ] ThemeProvider.tsx creado
- [ ] FdeProvider.tsx creado
- [ ] Tests creados y pasan

### Mover componentes

- [ ] Window movido con tests
- [ ] Taskbar movido con tests
- [ ] Desktop movido con tests
- [ ] Shared components movidos
- [ ] Barrel exports creados

### Actualizar main repo

- [ ] Imports actualizados
- [ ] Código duplicado eliminado
- [ ] Storybook funciona

### Actualizar ferre-fran

- [ ] App.tsx simplificado a 3 líneas
- [ ] Componentes locales eliminados
- [ ] Tests pasan

### Documentación

- [ ] getting-started.md actualizado
- [ ] api-reference.md actualizado
- [ ] CHANGELOG.md actualizado

### Validación

- [ ] Main repo funciona
- [ ] ferre-fran funciona con 3 líneas
- [ ] Fuente única de verdad verificada
- [ ] Storybook en GitHub Pages funciona

---

**Total de archivos:** ~45 archivos
**Estimación:** 2-3 días de trabajo
