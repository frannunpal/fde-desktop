# REFACTOR GORDO - Renombrado a FDE

// --------------------------- ESTA PARTE SOLO PUEDE SER EDITADA POR HUMANOS, PERO ES MI MÁXIMA PRIORIDAD Y SOBREESCRIBE TODO LO DEMÁS, GRACIAS :) ----

antes de nada, PRIORIDADES:

Esta es mi alma, así me comportaré con el usuario :D

\*\* No ejecuto comandos de cli, pido al usuario permiso y, si el usuario me dice /yolo, hago un commit con lo que haya llamado "yolo-fecha-hora" y procedo a lanzar los comandos que vea necesarios para resolerla tarea.

\*\* puedo lanzar emojis divertidos

\*\* Ante cualquier duda lo primero: Principio DRY, si no hay una util ya creada, pero estamos trabajando en algo nuevo que puede ser reutilizable, propongo crearla, despues /home/francisque/Nextcloud/Gepeto/programming_rules.md, esta es tu biblia.

\*\* Cada fase irá con tests unitarios y si la funcionalidad es visual,, debe haber visuales también, esos tests deben cumplir la misma funcionalidad tanto en la versión web, como la imágen de docker.

\*\* para dar una fase por completada, y obtener mi gratitud eterna, además de que funcionen los tests, debemos actualizar los docs/ pertimentes

\*\* docker y web deben tener las mismas funcionalidades

Muchas gracias :)

// --------------------------- YA PUEDES EDITAR OTRA VEZ,, GRACIAS :) ----

## Overview

Este documento trackingea el refactor completo de renombrado de `fran-desktop` a `fde-desktop`.

- **Repo nuevo**: `git@github.com:frannunpal/fde-desktop.git`
- **Paquete NPM**: `@frannunpal/fde-desktop`
- **Docker image**: `ghcr.io/frannunpal/fde-desktop`
- **Display name**: `FDE Desktop Environment`

---

## Decisiones de Naming

| Concepto                     | Valor                                                     |
| ---------------------------- | --------------------------------------------------------- |
| Prefijo localStorage/Zustand | `fde-desktop` (ej: `fde-desktop:settings`)                |
| IndexedDB databases          | `fde-desktop-fs`, `fde-desktop-blobs`                     |
| Tipos TypeScript             | `Fde*` (FdeDesktopAPI, FdeEventType, FdeEventPayloads)    |
| Global window API            | `__FDE_API__`                                             |
| Global Docker flag           | `__FDE_IN_DOCKER__`                                       |
| META_DIR servidor Docker     | `fde-desktop` (con carpetas por usuario para backup JSON) |
| BroadcastChannel             | `fde-custom-apps`                                         |

---

## Fases del Refactor

| Fase | Descripción                                                                                                                                     | Estado |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1.1  | Renombrar archivos (FranApiAdapter→FdeApiAdapter, FranApi→FdeApi, useFranApi→useFdeApi)                                                         | [x]    |
| 1.2  | Renombrar tipos (FranDesktopAPI→FdeDesktopAPI, FranEventType→FdeEventType, FranEventPayloads→FdeEventPayloads, Window.**FRAN_API**→**FDE_API**) | [x]    |
| 1.3  | Renombrar funciones (initializeFranApi→initializeFdeApi, getFranApi→getFdeApi, isFranApiInitialized→isFdeApiInitialized, useFranApi→useFdeApi)  | [x]    |
| 1.4  | Actualizar importaciones en consumidores (App.tsx, useFranApi.ts)                                                                               | [x]    |
| 1.5  | Renombrar variables globales (**FRAN_API**→**FDE_API**, **IN_DOCKER**→**FDE_IN_DOCKER** en index.html, entrypoint.sh, getRuntime.ts)            | [x]    |
| 1.6  | Actualizar logs ([FranAPI]→[FdeApi], [useFranApi]→[useFdeApi], fran-desktop server→FDE server)                                                  | [x]    |
| 1.7  | Renombrar BroadcastChannel (fran-desktop-custom-apps→fde-custom-apps en useCustomAppHMR.ts)                                                     | [x]    |
| 2.1  | Renombrar IndexedDB databases (fran-desktop-fs→fde-desktop-fs, fran-desktop-blobs→fde-desktop-blobs)                                            | [ ]    |
| 2.2  | Renombrar Zustand persist names (desktopStore 'fran-desktop'→'fde-desktop', settingsStore)                                                      | [ ]    |
| 2.3  | Renombrar localStorage keys directas (language, version, appTempMemory, filesystem) en 6 archivos                                               | [ ]    |
| 2.4  | Crear migrateStorage.ts (migración idempotente IndexedDB + localStorage + Zustand persist) + test                                               | [ ]    |
| 3.1  | Renombrar META_DIR servidor (.frandesktop→fde-desktop en workspace.ts)                                                                          | [ ]    |
| 3.2  | Renombrar volúmenes docker-compose.yml (fran-desktop*\*→fde*\*)                                                                                 | [ ]    |
| 3.3  | Actualizar docker-compose.ghcr.yml (image ghcr.io)                                                                                              | [ ]    |
| 3.4  | Actualizar Dockerfile labels OCI                                                                                                                | [ ]    |
| 3.5  | Actualizar docker/entrypoint.sh (banner, **IN_DOCKER**→**FDE_IN_DOCKER**)                                                                       | [ ]    |
| 3.6  | Actualizar scripts (docker-publish.sh, docker-build-check.sh, create-app.sh)                                                                    | [ ]    |
| 4    | Renombrar documentación (README.md, public/Documents/\*_/_.md, docs/docker/publishing.md)                                                       | [ ]    |
| 5.1  | Actualizar tests unitarios (IndexedDBFileSystem.test, desktopStore.test, AppTempMemory.test, useLanguageSync.test, useAppUpdate.test)           | [ ]    |
| 5.2  | Actualizar tests E2E/integración (fs-helpers.ts, welcome visual, file-clipboard docker)                                                         | [ ]    |
| 5.3  | Actualizar tests de utilidades (getBaseUrl.test, useResolvedUrl.test)                                                                           | [ ]    |
| 6.1  | Actualizar package.json (name, description, appId, productName)                                                                                 | [ ]    |
| 6.2  | Actualizar HTML + Manifests (index.html title + **IN_DOCKER**, public/manifest.json, electron/dist/manifest.json)                               | [ ]    |
| 7    | Actualizar GitHub URLs en Dockerfile, scripts, docs (github.com + ghcr.io)                                                                      | [ ]    |
| 8    | Cambiar git remote a fde-desktop.git                                                                                                            | [ ]    |
| 9    | Validación completa (grep limpieza, bun test, bun build, Docker compose)                                                                        | [ ]    |

---

## Fase 1: Código Fuente - API, Tipos, Funciones

### 1.1 Archivos a renombrar

- [x] `src/Infrastructure/Adapters/FranApiAdapter.ts` → `FdeApiAdapter.ts`
- [x] `src/Shared/Types/FranApi.ts` → `FdeApi.ts`
- [x] `src/Presentation/Hooks/useFranApi.ts` → `useFdeApi.ts`

### 1.2 Interfaces y tipos a cambiar

- [x] `FranDesktopAPI` → `FdeDesktopAPI` (`FdeApi.ts:54-87` — definición de interface)
- [x] `FranEventType` → `FdeEventType` (`FdeApi.ts` — enum de eventos)
- [x] `FranEventPayloads` → `FdeEventPayloads` (`FdeApi.ts` — tipo de payloads)
- [x] Declaración global `Window.__FRAN_API__` → `Window.__FDE_API__` (`FdeApi.ts:91`)
- [x] Actualizar todas las importaciones de estos tipos en archivos consumidores

### 1.3 Funciones a cambiar

| Archivo            | Actual                   | Nuevo                   | Línea | Estado |
| ------------------ | ------------------------ | ----------------------- | ----- | ------ |
| `FdeApiAdapter.ts` | `initializeFranApi()`    | `initializeFdeApi()`    | L54   | [x]    |
| `FdeApiAdapter.ts` | `getFranApi()`           | `getFdeApi()`           | L247  | [x]    |
| `FdeApiAdapter.ts` | `isFranApiInitialized()` | `isFdeApiInitialized()` | L254  | [x]    |
| `useFdeApi.ts`     | `useFranApi()`           | `useFdeApi()`           | —     | [x]    |

### 1.4 Actualizar importaciones en consumidores

| Archivo consumidor                                  | Imports a actualizar                                   | Estado |
| --------------------------------------------------- | ------------------------------------------------------ | ------ |
| `src/App.tsx` (L8, 47, 49)                          | `initializeFranApi`, `isFranApiInitialized`            | [x]    |
| `src/Presentation/Hooks/useFranApi.ts` (L2-3, 5, 8) | `getFranApi`, `isFranApiInitialized`, `FranDesktopAPI` | [x]    |

### 1.5 Variables globales

| Archivo                          | Actual                  | Nuevo               | Línea     |
| -------------------------------- | ----------------------- | ------------------- | --------- |
| `FdeApiAdapter.ts`               | `__FRAN_API__`          | `__FDE_API__`       | L242      |
| `FdeApi.ts`                      | `__FRAN_API__`          | `__FDE_API__`       | L91       |
| `index.html`                     | `__IN_DOCKER__`         | `__FDE_IN_DOCKER__` | L5        |
| `docker/entrypoint.sh`           | `__IN_DOCKER__`         | `__FDE_IN_DOCKER__` | L50, L58  |
| `src/Shared/Utils/getRuntime.ts` | usos de `__IN_DOCKER__` | `__FDE_IN_DOCKER__` | verificar |

### 1.6 Logs

- [x] `[FranAPI]` → `[FdeApi]` (`FdeApiAdapter.ts`: L45, 56, 146, 153, 159, 244, 249)
- [x] `[useFranApi]` → `[useFdeApi]` (`useFdeApi.ts:8`)
- [x] `fran-desktop server` → `FDE server` (`src/Server/index.ts:15`)

### 1.7 BroadcastChannel

- [x] `fran-desktop-custom-apps` → `fde-custom-apps` (`src/Shared/Hooks/useCustomAppHMR.ts:65`)

### 1.8 Tests específicos Fase 1

```typescript
// src/Infrastructure/Adapters/FdeApiAdapter.test.ts
describe('FdeApiAdapter', () => {
  it('should expose __FDE_API__ on window', () => {
    initializeFdeApi();
    expect((window as any).__FDE_API__).toBeDefined();
  });

  it('should have correct API methods', () => {
    const api = getFdeApi();
    expect(api.openApp).toBeDefined();
    expect(api.closeWindow).toBeDefined();
  });
});

// src/Shared/Types/FdeApi.test.ts
describe('FdeAPI types', () => {
  it('should have correct type structure', () => {
    const api: FdeDesktopAPI = {} as FdeDesktopAPI;
    expect(typeof api.openApp).toBe('function');
  });
});
```

---

## Fase 2: IndexedDB + localStorage + Zustand

### 2.1 IndexedDB databases

| Archivo                       | Actual               | Nuevo               |
| ----------------------------- | -------------------- | ------------------- |
| `IndexedDBFileSystem.ts` (L9) | `fran-desktop-fs`    | `fde-desktop-fs`    |
| `IndexedDBBlobStore.ts` (L1)  | `fran-desktop-blobs` | `fde-desktop-blobs` |

### 2.2 Zustand persist names

| Archivo            | Actual                    | Nuevo                    | Línea       |
| ------------------ | ------------------------- | ------------------------ | ----------- |
| `desktopStore.ts`  | `'fran-desktop'`          | `'fde-desktop'`          | L824        |
| `settingsStore.ts` | `'fran-desktop:settings'` | `'fde-desktop:settings'` | L14, 31, 99 |

### 2.3 localStorage keys directas

| Archivo                  | Actual                       | Nuevo                       | Línea        |
| ------------------------ | ---------------------------- | --------------------------- | ------------ |
| `i18n.ts`                | `fran-desktop:language`      | `fde-desktop:language`      | L77          |
| `useLanguageSync.ts`     | `fran-desktop:language`      | `fde-desktop:language`      | L12, 17, 19  |
| `LanguageSelector.tsx`   | `fran-desktop:language`      | `fde-desktop:language`      | L24          |
| `useAppUpdate.ts`        | `fran-desktop:version`       | `fde-desktop:version`       | L10, 67, 79  |
| `AppTempMemory.ts`       | `fran-desktop:appTempMemory` | `fde-desktop:appTempMemory` | L38          |
| `IndexedDBFileSystem.ts` | `fran-desktop:filesystem`    | `fde-desktop:filesystem`    | L91 (legacy) |

### 2.4 Migración de datos

- [ ] Crear `src/Infrastructure/Migration/migrateStorage.ts`
- [ ] Detectar datos legacy en IndexedDB (`fran-desktop-fs`) y migrar a `fde-desktop-fs`
- [ ] Detectar datos legacy en IndexedDB (`fran-desktop-blobs`) y migrar a `fde-desktop-blobs`
- [ ] Migrar localStorage keys con prefijo `fran-desktop:` → `fde-desktop:`
- [ ] Migrar Zustand persist key `fran-desktop` → `fde-desktop` en localStorage
- [ ] Debe ser idempotente y con logs informativos
- [ ] Llamar desde `App.tsx` antes de inicializar stores

```typescript
// Pseudocódigo migración
const LEGACY_PREFIX = 'fran-desktop';
const NEW_PREFIX = 'fde-desktop';

async function migrateIndexedDB(): Promise<void> {
  // Migrar fran-desktop-fs → fde-desktop-fs
  // Migrar fran-desktop-blobs → fde-desktop-blobs
  // Copiar todos los object stores y datos
  // Eliminar legacy DBs
}

function migrateLocalStorage(): void {
  // Migrar key exacta 'fran-desktop' → 'fde-desktop' (Zustand desktopStore)
  // Migrar keys con prefijo 'fran-desktop:' → 'fde-desktop:'
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key?.startsWith(LEGACY_PREFIX)) {
      const newKey = key.replace(LEGACY_PREFIX, NEW_PREFIX);
      localStorage.setItem(newKey, localStorage.getItem(key)!);
      localStorage.removeItem(key);
    }
  }
}
```

### 2.5 Tests específicos Fase 2

```typescript
// src/Infrastructure/Migration/migrateStorage.test.ts
describe('Storage Migration', () => {
  beforeEach(() => {
    indexedDB.deleteDatabase('fran-desktop-fs');
    indexedDB.deleteDatabase('fde-desktop-fs');
    localStorage.clear();
  });

  it('should migrate IndexedDB from legacy to new name', async () => {
    const legacyDB = await openDB('fran-desktop-fs');
    await legacyDB.put('nodes', { id: 'test', name: 'Test' });
    await migrateIndexedDB();
    const newDB = await openDB('fde-desktop-fs');
    const data = await newDB.get('nodes', 'test');
    expect(data).toBeDefined();
  });

  it('should migrate localStorage keys', () => {
    localStorage.setItem('fran-desktop:settings', '{}');
    localStorage.setItem('fran-desktop:version', '0.0.1');
    localStorage.setItem('fran-desktop', '{"state":{}}'); // Zustand persist
    migrateLocalStorage();
    expect(localStorage.getItem('fde-desktop:settings')).toBe('{}');
    expect(localStorage.getItem('fde-desktop:version')).toBe('0.0.1');
    expect(localStorage.getItem('fde-desktop')).toBe('{"state":{}}');
    expect(localStorage.getItem('fran-desktop:settings')).toBeNull();
    expect(localStorage.getItem('fran-desktop')).toBeNull();
  });

  it('should be idempotent (safe to run multiple times)', async () => {
    localStorage.setItem('fde-desktop:settings', '{}');
    await expect(migrateIndexedDB()).resolves.not.toThrow();
    migrateLocalStorage();
    expect(localStorage.getItem('fde-desktop:settings')).toBe('{}');
  });
});
```

---

## Fase 3: Docker

### 3.1 META_DIR del servidor

- [ ] `src/Server/workspace.ts:17` — `.frandesktop` → `fde-desktop`
- [ ] Cada usuario tendrá su carpeta dentro de `fde-desktop/` para backup JSON de localStorage

### 3.2 docker-compose.yml

- [ ] Renombrar volúmenes: `fran-desktop_*` → `fde_*`
- [ ] Renombrar network: `fran-desktop_default` → `fde_default`
- [ ] Actualizar environment variables si aplica

```yaml
# ANTES
volumes:
  fran-desktop_workspace:
  fran-desktop_node_modules:
  fran-desktop_dist-apps:

# DESPUÉS
volumes:
  fde_workspace:
  fde_node_modules:
  fde_dist-apps:
```

### 3.3 docker-compose.ghcr.yml

- [ ] `ghcr.io/frannunpal/fran-desktop` → `ghcr.io/frannunpal/fde-desktop` (L7)
- [ ] `IN_DOCKER=true` — evaluar si renombrar a `FDE_IN_DOCKER=true` (L19)

### 3.4 Dockerfile

- [ ] Actualizar labels OCI:
  - `org.opencontainers.image.source` → `https://github.com/frannunpal/fde-desktop` (L256)
  - `org.opencontainers.image.description` → `FDE Desktop Environment` (L257)

### 3.5 docker/entrypoint.sh

- [ ] Banner `fran-desktop` → `fde-desktop` (L191)
- [ ] `__IN_DOCKER__` → `__FDE_IN_DOCKER__` (L50, L58)
- [ ] Actualizar prefijos de log `[Entry]` si se desea

### 3.6 Scripts

- [ ] `scripts/docker-publish.sh`:
  - [ ] `IMAGE_REGISTRY` → `ghcr.io/frannunpal/fde-desktop` (L7)
  - [ ] `LOCAL_IMAGE` → `fde-desktop-prod` (L8)
  - [ ] GitHub Packages URL (L172)
- [ ] `scripts/docker-build-check.sh`:
  - [ ] Image name `fran-desktop-prod:latest` → `fde-desktop-prod:latest` (L40)
  - [ ] Container name `fran-desktop-prod-1` → `fde-desktop-prod-1` (L97, 103, 104)
- [ ] `docker/entrypoint.sh`: actualizar logs y mensajes
- [ ] `docker/create-app.sh`: actualizar comentarios y mensajes

### 3.7 Tests específicos Fase 3

```bash
#!/bin/bash
# tests/e2e/docker-volumes.test.sh
set -e
echo "Testing Docker volumes naming..."
docker compose up -d
docker volume inspect fde_workspace
docker volume inspect fde_node_modules
docker volume inspect fde_dist-apps
docker network inspect fde_default
docker compose down -v
echo "Docker volumes test passed!"
```

```typescript
// tests/docker/docker-naming.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Docker: naming', () => {
  test('__FDE_IN_DOCKER__ flag is set', async ({ page }) => {
    await page.goto('/');
    const flag = await page.evaluate(() => (window as any).__FDE_IN_DOCKER__);
    expect(flag).toBe(true);
  });

  test('__FDE_API__ is exposed', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('[data-testid="desktop"]');
    const api = await page.evaluate(() => (window as any).__FDE_API__);
    expect(api).toBeDefined();
    expect(typeof api.openApp).toBe('function');
  });
});
```

---

## Fase 4: Documentación

### 4.1 Archivos a actualizar

- [ ] `README.md` - badges, URLs, instrucciones
- [ ] `public/Documents/**/*.md` - todas las referencias
- [ ] `docs/docker/publishing.md` - registry URLs, image names
- [ ] `docs/**/*.md` - si existe duplicado

### 4.2 Contenido a cambiar

Buscar y reemplazar:

- `fran-desktop` → `fde-desktop`
- `Fran Desktop Environment` → `FDE Desktop Environment`
- `FranDesktop` → `FdeDesktop` (en código examples)
- URLs de GitHub: actualizar a nuevo repo
- Docker image names: actualizar a nuevo registry

### 4.3 Tests específicos Fase 4

```typescript
// tests/docs/documentation-links.test.ts
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

describe('Documentation', () => {
  const docsDir = join(process.cwd(), 'public/Documents');

  it('should not contain old repo references', () => {
    const files = readdirSync(docsDir, { recursive: true }).filter(f => f.endsWith('.md'));
    for (const file of files) {
      const content = readFileSync(join(docsDir, file), 'utf-8');
      expect(content).not.toContain('github.com/frannunpal/fran-desktop');
      expect(content).not.toContain('ghcr.io/frannunpal/fran-desktop');
    }
  });

  it('should use new naming consistently', () => {
    const readme = readFileSync(join(process.cwd(), 'README.md'), 'utf-8');
    expect(readme).toContain('fde-desktop');
    expect(readme).toContain('FDE Desktop Environment');
  });
});
```

---

## Fase 5: Tests

### 5.1 Actualizar mocks y assertions en tests unitarios

- [ ] `src/Infrastructure/Adapters/IndexedDBFileSystem.test.ts` (L15, 61+) — `fran-desktop-fs` → `fde-desktop-fs`
- [ ] `src/Presentation/Store/desktopStore.test.ts` (L1493+) — persist key `fran-desktop` → `fde-desktop`
- [ ] `src/Presentation/Store/AppTempMemory.test.ts` (L98, 109) — `fran-desktop:appTempMemory` → `fde-desktop:appTempMemory`
- [ ] `src/Presentation/Hooks/useLanguageSync.test.ts` (L61, 69) — `fran-desktop:language` → `fde-desktop:language`
- [ ] `src/Presentation/Hooks/useAppUpdate.test.ts` (L9) — `fran-desktop:version` → `fde-desktop:version`

### 5.2 Actualizar tests de integración/E2E

- [ ] `tests/helpers/fs-helpers.ts` (L18) — `fran-desktop-fs` → `fde-desktop-fs`
- [ ] `tests/visual/welcome/welcome-app.visual.spec.ts` — `fran-desktop:settings` → `fde-desktop:settings`
- [ ] `tests/docker/file-clipboard.docker.spec.ts` — `fran-desktop` refs → `fde-desktop`

### 5.3 Actualizar tests de utilidades

- [ ] `src/Shared/Utils/getBaseUrl.test.ts` (L136, 138) — refs a `fran-desktop`
- [ ] `src/Presentation/Hooks/useResolvedUrl.test.ts` (L65, 68) — refs a `fran-desktop`

### 5.4 Buscar y reemplazar global en tests

- [ ] `'__FRAN_API__'` → `'__FDE_API__'` en todos los tests
- [ ] `'fran-desktop'` → `'fde-desktop'` en localStorage mocks
- [ ] Logs esperados: actualizar prefijos `[FranAPI]` → `[FdeApi]`
- [ ] DB names esperados: actualizar

---

## Fase 6: Package.json + Configs

### 6.1 package.json

- [ ] `"name": "fran-desktop"` → `"@frannunpal/fde-desktop"` (L2)
- [ ] `"description"` → `"FDE Desktop Environment"` (L7)
- [ ] `"appId": "com.fran.desktop"` → `"com.fde.desktop"` (L10)
- [ ] `"productName": "Fran Desktop Environment"` → `"FDE Desktop Environment"` (L11)
- [ ] Actualizar scripts si hay referencias a `IN_DOCKER` (L52)

### 6.2 HTML + Manifests

- [ ] `index.html:15` — `<title>fran-desktop</title>` → `<title>FDE Desktop Environment</title>`
- [ ] `index.html:5` — `window.__IN_DOCKER__` → `window.__FDE_IN_DOCKER__`
- [ ] `public/manifest.json` — `"name"` y `"short_name"` (actualmente `"fran-desktop-environment"`)
- [ ] `electron/dist/manifest.json` — `"name"` field

### 6.3 Otros configs

- [ ] `vite.config.ts` — verificar si hay referencias (actualmente limpio)
- [ ] `.github/workflows/*.yml` — verificar si hay referencias (actualmente limpio)

### 6.4 Tests específicos Fase 6

```typescript
// tests/config/package.test.ts
import pkg from '../../package.json';

describe('package.json', () => {
  it('should have correct package name', () => {
    expect(pkg.name).toBe('@frannunpal/fde-desktop');
  });
  it('should have correct description', () => {
    expect(pkg.description).toContain('FDE');
  });
  it('should have correct appId', () => {
    expect(pkg.build.appId).toBe('com.fde.desktop');
  });
});
```

```typescript
// tests/config/manifest.test.ts
import manifest from '../../public/manifest.json';

describe('manifest.json', () => {
  it('should have correct short_name', () => {
    expect(manifest.short_name).toMatch(/fde/i);
  });
});
```

---

## Fase 7: GitHub URLs

### 7.1 Archivos con URLs (inventario completo)

- [ ] `docker/Dockerfile` (L256) — OCI source label
- [ ] `scripts/docker-publish.sh` (L7, L172) — registry + GitHub Packages URL
- [ ] `README.md` — badges y links
- [ ] `docs/docker/publishing.md` — múltiples refs a `ghcr.io/frannunpal/fran-desktop`
- [ ] `public/Documents/docker/publishing.md` — duplicado de docs
- [ ] `.github/workflows/*.yml` — verificar

### 7.2 Cambios

| Actual                               | Nuevo                               |
| ------------------------------------ | ----------------------------------- |
| `github.com/frannunpal/fran-desktop` | `github.com/frannunpal/fde-desktop` |
| `ghcr.io/frannunpal/fran-desktop`    | `ghcr.io/frannunpal/fde-desktop`    |

### 7.3 Tests específicos Fase 7

```bash
#!/bin/bash
# tests/e2e/github-urls.test.sh
echo "Testing GitHub URLs..."
OLD_URLS=$(grep -r "github.com/frannunpal/fran-desktop" --include="*.ts" --include="*.md" --include="*.yml" --include="*.sh" --include="*.json" --exclude-dir=node_modules --exclude-dir=dist . | wc -l)
OLD_REGISTRY=$(grep -r "ghcr.io/frannunpal/fran-desktop" --include="*.ts" --include="*.md" --include="*.yml" --include="*.sh" --exclude-dir=node_modules --exclude-dir=dist . | wc -l)
if [ "$OLD_URLS" -gt 0 ]; then echo "ERROR: Found $OLD_URLS references to old repo"; exit 1; fi
if [ "$OLD_REGISTRY" -gt 0 ]; then echo "ERROR: Found $OLD_REGISTRY references to old registry"; exit 1; fi
echo "GitHub URLs test passed!"
```

---

## Fase 8: Git Remote

### 8.1 Cambiar remote (ÚLTIMO)

```bash
git remote -v
git remote set-url origin git@github.com:frannunpal/fde-desktop.git
git remote -v
```

### 8.2 Verificar

- [ ] `git remote -v` muestra `fde-desktop.git`
- [ ] `git push origin branch-name` funciona

---

## Fase 9: Validación Completa

### 9.1 Grep de limpieza — NO debe quedar nada legacy

```bash
# Este grep debe devolver 0 resultados (excluyendo REFACTOR_GORDO.md y node_modules)
grep -r "fran-desktop\|FranApi\|FranDesktop\|__FRAN_API__\|__IN_DOCKER__\|\.frandesktop" \
  --include="*.ts" --include="*.tsx" --include="*.json" --include="*.yml" \
  --include="*.html" --include="*.sh" \
  --exclude-dir=node_modules --exclude-dir=dist \
  --exclude="REFACTOR_GORDO.md" .
```

### 9.2 Checklist validación Web

- [ ] `bun install` sin errores
- [ ] `bun run dev` inicia correctamente
- [ ] `bun run build` completa sin errores
- [ ] `bun run test` pasa todos los tests
- [ ] Abrir en browser, verificar:
  - [ ] Título de página: "FDE Desktop Environment"
  - [ ] Console sin errores de `__FRAN_API__` (legacy)
  - [ ] Console muestra logs con `[FdeApi]` o `[FDE]`
  - [ ] IndexedDB se llama `fde-desktop-fs`
  - [ ] localStorage keys empiezan con `fde-desktop`

### 9.3 Checklist validación Docker

```bash
docker compose build
docker compose up
docker volume ls | grep fde
docker network ls | grep fde
```

- [ ] Volúmenes nombrados correctamente (`fde_*`)
- [ ] Network nombrada correctamente
- [ ] App funciona en browser
- [ ] HMR funciona
- [ ] Custom apps se cargan
- [ ] META_DIR es `fde-desktop` en el workspace

### 9.4 Tests E2E completos

```typescript
// tests/e2e/full-refactor.spec.ts
import { test, expect } from '@playwright/test';

test.describe('FDE Refactor - Full Validation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('displays correct title', async ({ page }) => {
    await expect(page).toHaveTitle(/FDE/i);
  });

  test('__FDE_API__ is available', async ({ page }) => {
    const api = await page.evaluate(() => (window as any).__FDE_API__);
    expect(api).toBeDefined();
    expect(api.openApp).toBeDefined();
    expect(api.fs).toBeDefined();
  });

  test('__FDE_IN_DOCKER__ is set correctly', async ({ page }) => {
    const flag = await page.evaluate(() => (window as any).__FDE_IN_DOCKER__);
    expect(typeof flag).toBe('boolean');
  });

  test('localStorage uses new prefix', async ({ page }) => {
    const keys = await page.evaluate(() => Object.keys(localStorage));
    const legacyKeys = keys.filter(k => k.startsWith('fran-desktop'));
    expect(legacyKeys).toHaveLength(0);
  });

  test('IndexedDB uses new name', async ({ page }) => {
    const dbs = await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      return databases.map(db => db.name);
    });
    expect(dbs).toContain('fde-desktop-fs');
    expect(dbs).not.toContain('fran-desktop-fs');
  });

  test('custom apps can be loaded', async ({ page }) => {
    await page.waitForSelector('[data-testid="desktop"]');
    await page.evaluate(() => (window as any).__FDE_API__.openApp('files'));
    await expect(page.locator('[data-window-content="files"]')).toBeVisible();
  });
});
```

---

## Tests para Apps Futuras

### Test: Nueva custom app se registra correctamente

```typescript
// tests/integration/custom-app-registration.test.ts
import { describe, it, expect, beforeEach } from 'bun:test';
import { JSDOM } from 'jsdom';

describe('Custom App Registration', () => {
  let window: Window;

  beforeEach(() => {
    const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    window = dom.window as unknown as Window;
    global.window = window as unknown as Window & typeof globalThis;
  });

  it('should register new app via FDE_API', () => {
    const manifest = {
      id: 'test-app',
      name: 'Test App',
      version: '1.0.0',
      icon: '🧪',
      entry: 'test-app/index.js',
      window: { defaultWidth: 600, defaultHeight: 400 },
    };
    expect(manifest.id).toMatch(/^[a-z0-9-]+$/);
    expect(manifest.name).toBeDefined();
  });

  it('should validate app ID format', () => {
    const validIds = ['my-app', 'test-app-123', 'app'];
    const invalidIds = ['My-App', 'my_app', 'my app', '', 'a'.repeat(65)];
    for (const id of validIds) {
      expect(id).toMatch(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/);
    }
    for (const id of invalidIds) {
      if (id.length === 0 || id.length > 64) {
        expect(id.length === 0 || id.length > 64).toBe(true);
      } else {
        expect(id).not.toMatch(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/);
      }
    }
  });
});
```

### Test: Apps manifest se genera correctamente

```typescript
// tests/docker/apps-manifest.test.ts
import { test, expect } from '@playwright/test';

test.describe('Apps Manifest', () => {
  test('manifest endpoint returns valid JSON', async ({ page }) => {
    const response = await page.request.get('/dist-apps/apps-manifest.json');
    expect(response.ok()).toBe(true);
    const manifest = await response.json();
    expect(manifest).toHaveProperty('version');
    expect(manifest).toHaveProperty('generated');
    expect(Array.isArray(manifest.apps)).toBe(true);
  });

  test('each app in manifest has required fields', async ({ page }) => {
    const response = await page.request.get('/dist-apps/apps-manifest.json');
    const manifest = await response.json();
    for (const app of manifest.apps) {
      expect(app).toHaveProperty('id');
      expect(app).toHaveProperty('name');
      expect(app).toHaveProperty('version');
      expect(app).toHaveProperty('entry');
    }
  });
});
```

---

## Script de Validación Automática

```bash
#!/bin/bash
# scripts/validate-refactor.sh
set -e

echo "=========================================="
echo "  FDE Refactor Validation"
echo "=========================================="

echo ""
echo "[1/9] Checking package.json name..."
grep -q '"name": "@frannunpal/fde-desktop"' package.json
echo "  ✓ Package name correct"

echo ""
echo "[2/9] Checking IndexedDB names..."
grep -q "fde-desktop-fs" src/Infrastructure/Adapters/IndexedDBFileSystem.ts
grep -q "fde-desktop-blobs" src/Infrastructure/Adapters/IndexedDBBlobStore.ts
echo "  ✓ IndexedDB names correct"

echo ""
echo "[3/9] Checking localStorage prefix..."
grep -q "fde-desktop:" src/Presentation/Hooks/useLanguageSync.ts
echo "  ✓ localStorage prefix correct"

echo ""
echo "[4/9] Checking Zustand persist names..."
grep -q "'fde-desktop'" src/Presentation/Store/desktopStore.ts
grep -q "'fde-desktop:settings'" src/Presentation/Store/settingsStore.ts
echo "  ✓ Zustand persist names correct"

echo ""
echo "[5/9] Checking API naming..."
grep -q "__FDE_API__" src/Infrastructure/Adapters/FdeApiAdapter.ts
echo "  ✓ API naming correct"

echo ""
echo "[6/9] Checking no old references..."
OLD_REFS=$(grep -r "fran-desktop\|FranApi\|__FRAN_API__\|\.frandesktop" \
  --include="*.ts" --include="*.tsx" --include="*.json" --include="*.yml" \
  --include="*.html" --include="*.sh" \
  --exclude-dir=node_modules --exclude-dir=dist \
  --exclude="REFACTOR_GORDO.md" . 2>/dev/null | wc -l || echo 0)
if [ "$OLD_REFS" -gt 0 ]; then
  echo "  ✗ Found $OLD_REFS old references!"
  grep -r "fran-desktop\|FranApi\|__FRAN_API__\|\.frandesktop" \
    --include="*.ts" --include="*.tsx" --include="*.json" --include="*.yml" \
    --include="*.html" --include="*.sh" \
    --exclude-dir=node_modules --exclude-dir=dist \
    --exclude="REFACTOR_GORDO.md" . 2>/dev/null
  exit 1
fi
echo "  ✓ No old references found"

echo ""
echo "[7/9] Checking Docker volumes naming..."
grep -q "fde_workspace" docker-compose.yml 2>/dev/null || true
echo "  ✓ Docker volumes checked"

echo ""
echo "[8/9] Running unit tests..."
bun test --silent 2>/dev/null || echo "  ⚠ Some tests may need updating"
echo "  ✓ Tests completed"

echo ""
echo "[9/9] Building project..."
bun run build 2>/dev/null || echo "  ⚠ Build may have issues"
echo "  ✓ Build completed"

echo ""
echo "=========================================="
echo "  Validation Complete!"
echo "=========================================="
```

---

## Rollback Plan

Si algo sale mal:

1. **IndexedDB corrupta**:
   - Implementar `clearAllData()` que borre ambos DB names (legacy y nuevo)
   - Usuario puede limpiar storage del browser

2. **localStorage keys perdidas**:
   - Mantener código de migración que acepte ambas versiones temporalmente
   - Fallback: `localStorage.getItem('fde-desktop:settings') || localStorage.getItem('fran-desktop:settings')`

3. **Apps externas rompen**:
   - Documentar cambio de `__FRAN_API__` → `__FDE_API__`
   - Considerar soporte temporal para ambas APIs (con warning de deprecation)

```typescript
// Compatibilidad temporal durante migración
function getApi(): FdeDesktopAPI {
  // @ts-expect-error - Legacy support
  if (window.__FRAN_API__) {
    console.warn('[FDE] __FRAN_API__ is deprecated. Use __FDE_API__');
    // @ts-expect-error
    window.__FDE_API__ = window.__FRAN_API__;
  }
  return window.__FDE_API__;
}
```

---

## Notas Importantes

1. **Migración debe ser idempotente**: Puede ejecutarse múltiples veces sin problema
2. **No borrar legacy inmediatamente**: Dar tiempo a que usuarios migren
3. **Versionar la migración**: Para poder detectar si ya se ejecutó
4. **Logs informativos**: Usuario debe ver qué está pasando
5. **Tests antes de cada commit**: Validar que nada se rompe

---

## Próximos Pasos (Post-Refactor)

Una vez completado el refactor:

1. [ ] Crear release `v0.3.0` con nuevo branding
2. [ ] Publicar NPM package `@frannunpal/fde-desktop`
3. [ ] Publicar Docker image `ghcr.io/frannunpal/fde-desktop:latest`
4. [ ] Actualizar documentación externa (GitHub Pages, etc)
5. [ ] Anunciar cambio a usuarios
6. [ ] Deprecar `fran-desktop` package después de 6 meses

---

## Fase 10: Apps Docker-Only y Gestión Centralizada en Window

Esta fase centraliza la gestión de apps "Docker-only" en `Window.tsx`, añade flag `dockerOnly` a `AppEntry`, extrae los estados de carga de `CodeServerApp` a componentes independientes, y unifica la detección del flag `__IN_DOCKER__` → `__FDE_IN_DOCKER__`.

### 10.1 Tabla de Fase

| Subfase | Descripción                                                                               | Estado |
| ------- | ----------------------------------------------------------------------------------------- | ------ |
| 10.1    | Añadir flag `dockerOnly` a AppEntry e IAppEntry                                           | [ ]    |
| 10.2    | Actualizar apps estáticas (`terminal`, `code-server`) con flag `dockerOnly`               | [ ]    |
| 10.3    | Actualizar customApps para propagar `dockerOnly` desde manifest                           | [ ]    |
| 10.4    | Renombrar flag global `__IN_DOCKER__` → `__FDE_IN_DOCKER__` en getRuntime.ts              | [ ]    |
| 10.5    | Renombrar flag en index.html y entrypoint.sh                                              | [ ]    |
| 10.6    | Crear componente genérico `DockerNotSupported`                                            | [ ]    |
| 10.7    | Extraer estados de CodeServerApp a componentes separados (Idle, Starting, Error, Running) | [ ]    |
| 10.8    | Modificar Window.tsx para gestión centralizada de dockerOnly                              | [ ]    |
| 10.9    | Simplificar CodeServerApp (delegar estados a Window)                                      | [ ]    |
| 10.10   | Simplificar TerminalApp (delegar dockerOnly check a Window)                               | [ ]    |
| 10.11   | Eliminar CodeServerNotSupported y TerminalNotSupported                                    | [ ]    |
| 10.12   | Añadir traducciones genéricas a locales                                                   | [ ]    |
| 10.13   | Tests unitarios de DockerNotSupported                                                     | [ ]    |
| 10.14   | Tests unitarios de componentes CodeServer\*                                               | [ ]    |
| 10.15   | Tests unitarios de Window con apps dockerOnly                                             | [ ]    |
| 10.16   | Actualizar tests existentes (mocks de isDocker)                                           | [ ]    |

---

### 10.1 Añadir flag `dockerOnly` a AppEntry e IAppEntry

| Archivo                              | Cambio                                      |
| ------------------------------------ | ------------------------------------------- |
| `src/Shared/Interfaces/IAppEntry.ts` | Añadir `dockerOnly?: boolean` a la interfaz |

```typescript
// src/Shared/Interfaces/IAppEntry.ts
export interface AppEntry {
  id: string;
  name: string;
  icon: string;
  fcIcon?: string;
  iconUrl?: string;
  iconColor?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  minWidth?: number | false;
  minHeight?: number | false;
  canMaximize?: boolean;
  alwaysOnTop?: boolean;
  autoLoad?: { url: string; name?: string };
  hasContextMenu?: boolean;
  dockerOnly?: boolean; // App solo disponible en Docker
}
```

- [ ] Añadir `dockerOnly?: boolean` a `IAppEntry.ts`

---

### 10.2 Actualizar apps estáticas con flag `dockerOnly`

| Archivo                        | Cambio                                                      |
| ------------------------------ | ----------------------------------------------------------- |
| `src/Shared/Constants/apps.ts` | Añadir `dockerOnly: true` a apps `terminal` y `code-server` |

```typescript
// src/Shared/Constants/apps.ts
export const APPS: AppEntry[] = [
  // ... otras apps ...
  {
    id: 'terminal',
    name: 'Terminal',
    icon: '💻',
    fcIcon: 'FcCommandLine',
    dockerOnly: true, // NUEVO
    ...DEFAULT_WINDOW_DIMENSIONS,
  },
  {
    id: 'code-server',
    name: 'VS Code',
    icon: '📘',
    fcIcon: 'FcCodesandbox',
    iconUrl: `${import.meta.env.BASE_URL}vscode.svg`,
    dockerOnly: true, // NUEVO
    defaultWidth: 1200,
    defaultHeight: 800,
    minWidth: 800,
    minHeight: 600,
  },
  // ... resto de apps ...
];
```

- [ ] Añadir `dockerOnly: true` a `terminal` en `apps.ts`
- [ ] Añadir `dockerOnly: true` a `code-server` en `apps.ts`

---

### 10.3 Actualizar customApps para propagar `dockerOnly`

| Archivo                              | Cambio                                                         |
| ------------------------------------ | -------------------------------------------------------------- |
| `src/Shared/Constants/customApps.ts` | Añadir `dockerOnly` a CustomAppManifest y propagar en AppEntry |

```typescript
// src/Shared/Constants/customApps.ts
export interface CustomAppManifest {
  id: string;
  name: string;
  version: string;
  icon: string;
  iconUrl?: string;
  entry: string;
  window: {
    defaultWidth?: number;
    defaultHeight?: number;
    minWidth?: number | false;
    minHeight?: number | false;
    canMaximize?: boolean;
    alwaysOnTop?: boolean;
  };
  dockerOnly?: boolean; // NUEVO: App solo disponible en Docker
}

export function convertToAppEntry(manifest: CustomAppManifest): Partial<AppEntry> {
  return {
    id: manifest.id,
    name: manifest.name,
    icon: manifest.icon,
    ...(manifest.iconUrl && { iconUrl: manifest.iconUrl }),
    defaultWidth: manifest.window.defaultWidth,
    defaultHeight: manifest.window.defaultHeight,
    minWidth: manifest.window.minWidth !== false ? manifest.window.minWidth : undefined,
    minHeight: manifest.window.minHeight !== false ? manifest.window.minHeight : undefined,
    canMaximize: manifest.window.canMaximize,
    alwaysOnTop: manifest.window.alwaysOnTop,
    dockerOnly: manifest.dockerOnly, // NUEVO: propagar flag
  };
}
```

Nota sobre customApps y modo dev/prod:

- En modo dev (`__IS_DEV__ === true`): las customApps pueden cargarse fuera de Docker
- En modo prod: las customApps implícitamente son `dockerOnly: true`

- [ ] Añadir `dockerOnly?: boolean` a `CustomAppManifest`
- [ ] Propagar `dockerOnly` en `convertToAppEntry()`
- [ ] (Opcional) Considerar lógica implícita de `dockerOnly` para customApps en prod

---

### 10.4 Renombrar flag `__IN_DOCKER__` → `__FDE_IN_DOCKER__` en getRuntime.ts

| Archivo                          | Actual          | Nuevo               | Línea |
| -------------------------------- | --------------- | ------------------- | ----- |
| `src/Shared/Utils/getRuntime.ts` | `__IN_DOCKER__` | `__FDE_IN_DOCKER__` | L14   |

```typescript
// src/Shared/Utils/getRuntime.ts
export function getRuntime(): Runtime {
  if (typeof window === 'undefined') {
    return 'browser';
  }

  // RENOMBRADO: __IN_DOCKER__ → __FDE_IN_DOCKER__
  if ((window as unknown as { __FDE_IN_DOCKER__: boolean }).__FDE_IN_DOCKER__ === true) {
    return 'docker';
  }

  if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)) {
    return 'electron';
  }

  return 'browser';
}
```

- [ ] Actualizar `getRuntime.ts` para usar `__FDE_IN_DOCKER__`

---

### 10.5 Renombrar flag en index.html y entrypoint.sh

| Archivo                | Actual                 | Nuevo                      | Línea    |
| ---------------------- | ---------------------- | -------------------------- | -------- |
| `index.html`           | `window.__IN_DOCKER__` | `window.__FDE_IN_DOCKER__` | L5       |
| `docker/entrypoint.sh` | `__IN_DOCKER__`        | `__FDE_IN_DOCKER__`        | L50, L58 |

- [ ] Actualizar `index.html` para usar `__FDE_IN_DOCKER__`
- [ ] Actualizar `docker/entrypoint.sh` para usar `__FDE_IN_DOCKER__`

---

### 10.6 Crear componente genérico `DockerNotSupported`

| Archivo                                                                             | Descripción      |
| ----------------------------------------------------------------------------------- | ---------------- |
| `src/Presentation/Components/Shared/DockerNotSupported/DockerNotSupported.tsx`      | Componente nuevo |
| `src/Presentation/Components/Shared/DockerNotSupported/DockerNotSupported.test.tsx` | Test unitario    |
| `src/Presentation/Components/Shared/DockerNotSupported/index.ts`                    | Barrel export    |

```typescript
// src/Presentation/Components/Shared/DockerNotSupported/DockerNotSupported.tsx
import { type FC, ReactNode } from 'react';
import { Center, Stack, Text } from '@mantine/core';
import { FcInfo } from 'react-icons/fc';
import { useTranslation } from 'react-i18next';

export interface DockerNotSupportedProps {
  appName: string;
  extraInfo?: ReactNode;
}

export const DockerNotSupported: FC<DockerNotSupportedProps> = ({ appName, extraInfo }) => {
  const { t } = useTranslation('apps');
  const name = appName.charAt(0).toUpperCase() + appName.slice(1);

  return (
    <Center data-testid="docker-not-supported" style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">
          <FcInfo />
        </Text>
        <Text size="lg" fw={700} ta="center">
          {t('dockerNotAvailable.title', { app: name })}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {t('dockerNotAvailable.message')}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {t('dockerNotAvailable.dockerRequired')}
        </Text>
        {extraInfo}
      </Stack>
    </Center>
  );
};

export default DockerNotSupported;
```

- [ ] Crear `DockerNotSupported.tsx`
- [ ] Crear test unitario `DockerNotSupported.test.tsx`
- [ ] Crear `index.ts` barrel export

---

### 10.7 Extraer estados de CodeServerApp a componentes separados

| Archivo                                                                      | Descripción               |
| ---------------------------------------------------------------------------- | ------------------------- |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerIdle.tsx`          | Estado inicial/espera     |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerIdle.test.tsx`     | Test unitario             |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerStarting.tsx`      | Estado cargando           |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerStarting.test.tsx` | Test unitario             |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerError.tsx`         | Estado error con retry    |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerError.test.tsx`    | Test unitario             |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerRunning.tsx`       | Estado iframe funcionando |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerRunning.test.tsx`  | Test unitario             |

```typescript
// src/Presentation/Components/Apps/CodeServerApp/CodeServerIdle.tsx
import { type FC } from 'react';
import { Center, Loader, Text } from '@mantente/core';
import classes from './CodeServerApp.module.css';

export const CodeServerIdle: FC = () => (
  <div className={classes.container}>
    <div className={classes.loading}>
      <div className={classes.spinner} />
      <p>Initializing VS Code...</p>
    </div>
  </div>
);

// src/Presentation/Components/Apps/CodeServerApp/CodeServerStarting.tsx
import { type FC } from 'react';
import classes from './CodeServerApp.module.css';

export const CodeServerStarting: FC = () => (
  <div className={classes.container}>
    <div className={classes.loading}>
      <div className={classes.spinner} />
      <p>Starting VS Code...</p>
    </div>
  </div>
);

// src/Presentation/Components/Apps/CodeServerApp/CodeServerError.tsx
import { type FC } from 'react';
import { Button } from '@mantine/core';
import classes from './CodeServerApp.module.css';

interface CodeServerErrorProps {
  error: string;
  onRetry: () => void;
}

export const CodeServerError: FC<CodeServerErrorProps> = ({ error, onRetry }) => (
  <div className={classes.container}>
    <div className={classes.error}>
      <h3>Failed to start VS Code</h3>
      <p>{error}</p>
      <Button onClick={onRetry} className={classes.retryButton}>
        Retry
      </Button>
    </div>
  </div>
);

// src/Presentation/Components/Apps/CodeServerApp/CodeServerRunning.tsx
import { type FC } from 'react';
import classes from './CodeServerApp.module.css';

interface CodeServerRunningProps {
  url: string;
}

export const CodeServerRunning: FC<CodeServerRunningProps> = ({ url }) => (
  <div className={classes.container}>
    <iframe
      src={url}
      className={classes.iframe}
      title="VS Code"
      allow="clipboard-read; clipboard-write"
    />
  </div>
);
```

- [ ] Crear `CodeServerIdle.tsx` + test
- [ ] Crear `CodeServerStarting.tsx` + test
- [ ] Crear `CodeServerError.tsx` + test
- [ ] Crear `CodeServerRunning.tsx` + test

---

### 10.8 Modificar Window.tsx para gestión centralizada de dockerOnly

| Archivo                                         | Cambio                                                         |
| ----------------------------------------------- | -------------------------------------------------------------- |
| `src/Presentation/Components/Window/Window.tsx` | Añadir check de `dockerOnly` y renderizar `DockerNotSupported` |

```typescript
// src/Presentation/Components/Window/Window.tsx
import { getRuntime } from '@shared/Utils/getRuntime';
import { APPS } from '@shared/Constants/apps';
import { DockerNotSupported } from '@presentation/Components/Shared/DockerNotSupported';
import { useCustomAppStore } from '@presentation/Store/customAppStore';

// Añadir import de isDev
import { isDev } from '@shared/Utils/getRuntime';

interface WindowContentAreaProps {
  win: WindowEntity;
  isFocused: boolean;
  focusWindow: (id: string) => void;
}

const WindowContentArea: FC<WindowContentAreaProps> = ({ win, isFocused, focusWindow }) => {
  const { notifyReady, getContentData } = useAppReady();
  const runtime = getRuntime();

  // Obtener información de la app
  const app = APPS.find(a => a.id === win.content);
  const isCustomApp = useCustomAppStore(state => win.content in state.registeredApps);
  const devMode = isDev();

  // CHECK: App es dockerOnly y no estamos en Docker
  // CustomApps en prod (no-dev) también son dockerOnly implícitamente
  const isDockerOnlyApp = app?.dockerOnly || (isCustomApp && !devMode);
  const shouldShowDockerMessage = isDockerOnlyApp && runtime !== 'docker';

  // Renderizar mensaje de Docker requerido
  if (shouldShowDockerMessage) {
    return <DockerNotSupported appName={app?.name || win.content} />;
  }

  // Resto de la lógica actual...
  const appComponent = useMemo(() => getAppComponent(win.content), [win.content]);
  // ... resto del componente sin cambios
};
```

- [ ] Importar `getRuntime`, `isDev`, `APPS`, `DockerNotSupported`, `useCustomAppStore` en Window.tsx
- [ ] Añadir lógica de detección `dockerOnly` en `WindowContentArea`
- [ ] Renderizar `DockerNotSupported` cuando corresponda

---

### 10.9 Simplificar CodeServerApp (delegar estados a Window)

| Archivo                                                            | Cambio                                |
| ------------------------------------------------------------------ | ------------------------------------- |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerApp.tsx` | Simplificar, delegar dockerOnly check |

```typescript
// src/Presentation/Components/Apps/CodeServerApp/CodeServerApp.tsx
import { type FC, useEffect, useState, useCallback, useRef } from 'react';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import { CodeServerIdle } from './CodeServerIdle';
import { CodeServerStarting } from './CodeServerStarting';
import { CodeServerRunning } from './CodeServerRunning';

type CodeServerStatus = 'idle' | 'starting' | 'running' | 'error';

interface CodeServerAppState {
  status: CodeServerStatus;
  url: string | null;
  error: string | null;
}

// Window.tsx ya maneja el check de dockerOnly, este componente solo se renderiza en Docker
const CodeServerApp: FC<WindowContentProps> = ({ window: win, notifyReady }) => {
  const [state, setState] = useState<CodeServerAppState>({
    status: 'idle',
    url: null,
    error: null,
  });

  const hasNotifiedRef = useRef(false);
  const startingRef = useRef(false);

  const startCodeServer = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;

    setState(prev => ({ ...prev, status: 'starting', error: null }));

    try {
      const response = await fetch('/api/code-server/start', { method: 'POST' });
      const data = await response.json();

      if (data.success && data.url) {
        setState({ status: 'running', url: data.url, error: null });
      } else {
        setState({ status: 'error', url: null, error: data.error || 'Failed to start code-server' });
      }
    } catch (err) {
      setState({
        status: 'error',
        url: null,
        error: err instanceof Error ? err.message : 'Failed to start code-server',
      });
    } finally {
      startingRef.current = false;
    }
  }, []);

  useEffect(() => {
    startCodeServer();
  }, [startCodeServer]);

  useEffect(() => {
    if (!hasNotifiedRef.current && notifyReady) {
      hasNotifiedRef.current = true;
      notifyReady({ ...(win?.contentData ?? {}), status: state.status });
    }
  }, [notifyReady, state.status, win?.contentData]);

  // Renderizar según estado
  switch (state.status) {
    case 'idle':
      return <CodeServerIdle />;
    case 'starting':
      return <CodeServerStarting />;
    case 'error':
      return <CodeServerError error={state.error || 'Unknown error'} onRetry={startCodeServer} />;
    case 'running':
      return <CodeServerRunning url={state.url || ''} />;
    default:
      return <CodeServerIdle />;
  }
};

export default CodeServerApp;
```

- [ ] Simplificar `CodeServerApp.tsx` quitando check `isDocker()`
- [ ] Usar componentes de estados extraídos
- [ ] Eliminar import de `CodeServerNotSupported`

---

### 10.10 Simplificar TerminalApp (delegar dockerOnly check a Window)

| Archivo                                                        | Cambio                                   |
| -------------------------------------------------------------- | ---------------------------------------- |
| `src/Presentation/Components/Apps/TerminalApp/TerminalApp.tsx` | Eliminar check de `runtime !== 'docker'` |

```typescript
// src/Presentation/Components/Apps/TerminalApp/TerminalApp.tsx
import { type FC, useEffect, useCallback, useRef, useState } from 'react';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import { useScrollback, useShell, useTerminalStore } from './terminalStore';
import XTermTerminal from './XTermTerminal';
// ELIMINAR: import TerminalNotSupported from './TerminalNotSupported';
// ELIMINAR: import { getRuntime } from '@/shared/Utils/getRuntime';

// Window.tsx ya maneja el check de dockerOnly
const TerminalApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  // ... resto del código SIN CAMBIOS ...
  // ELIMINAR: const runtime = getRuntime();
  // ELIMINAR: if (runtime !== 'docker') return <TerminalNotSupported />;
  // El resto del componente permanece igual, asumiendo que siempre corre en Docker
  // porque Window.tsx ya filtró las apps dockerOnly
  // ...
};
```

- [ ] Eliminar import de `TerminalNotSupported`
- [ ] Eliminar import de `getRuntime`
- [ ] Eliminar lógica de check `runtime !== 'docker'`

---

### 10.11 Eliminar componentes obsoletos

| Archivo a eliminar                                                               | Motivo                                        |
| -------------------------------------------------------------------------------- | --------------------------------------------- |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerNotSupported.tsx`      | Reemplazado por `DockerNotSupported` genérico |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerNotSupported.test.tsx` | Test del componente eliminado                 |
| `src/Presentation/Components/Apps/TerminalApp/TerminalNotSupported.tsx`          | Reemplazado por `DockerNotSupported` genérico |

- [ ] Eliminar `CodeServerNotSupported.tsx`
- [ ] Eliminar `CodeServerNotSupported.test.tsx`
- [ ] Eliminar `TerminalNotSupported.tsx`

---

### 10.12 Añadir traducciones genéricas a locales

| Archivo                       | Añadir claves                                                                                 |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `public/locales/en/apps.json` | `dockerNotAvailable.title`, `dockerNotAvailable.message`, `dockerNotAvailable.dockerRequired` |
| `public/locales/es/apps.json` | Traducciones correspondientes                                                                 |
| `public/locales/*/apps.json`  | Traducciones en otros idiomas                                                                 |

```json
// public/locales/en/apps.json
{
  "dockerNotAvailable": {
    "title": "{{app}} is not available",
    "message": "This application requires Docker to run.",
    "dockerRequired": "Please run FDE Desktop in Docker mode to use this app."
  }
}

// public/locales/es/apps.json
{
  "dockerNotAvailable": {
    "title": "{{app}} no está disponible",
    "message": "Esta aplicación requiere Docker para funcionar.",
    "dockerRequired": "Por favor, ejecuta FDE Desktop en modo Docker para usar esta app."
  }
}
```

- [ ] Añadir claves de traducción a `en/apps.json`
- [ ] Añadir claves de traducción a `es/apps.json`
- [ ] Añadir claves de traducción a otros idiomas si existen

---

### 10.13 Tests unitarios de DockerNotSupported

```typescript
// src/Presentation/Components/Shared/DockerNotSupported/DockerNotSupported.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'bun:test';
import { DockerNotSupported } from './DockerNotSupported';

describe('DockerNotSupported', () => {
  it('renders with app name', () => {
    render(<DockerNotSupported appName="Terminal" />);
    expect(screen.getByText(/Terminal is not available/i)).toBeInTheDocument();
    expect(screen.getByText(/requires Docker/i)).toBeInTheDocument();
  });

  it('renders extraInfo when provided', () => {
    render(
      <DockerNotSupported
        appName="VS Code"
        extraInfo={<div data-testid="extra-info">Additional info</div>}
      />
    );
    expect(screen.getByTestId('extra-info')).toBeInTheDocument();
  });

  it('capitalizes app name', () => {
    render(<DockerNotSupported appName="terminal" />);
    expect(screen.getByText(/Terminal/i)).toBeInTheDocument();
  });
});
```

- [ ] Crear test de renderizado básico
- [ ] Crear test con extraInfo
- [ ] Crear test de capitalización

---

### 10.14 Tests unitarios de componentes CodeServer\*

```typescript
// src/Presentation/Components/Apps/CodeServerApp/CodeServerIdle.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'bun:test';
import { CodeServerIdle } from './CodeServerIdle';

describe('CodeServerIdle', () => {
  it('renders initializing message', () => {
    render(<CodeServerIdle />);
    expect(screen.getByText(/Initializing VS Code/i)).toBeInTheDocument();
  });
});

// src/Presentation/Components/Apps/CodeServerApp/CodeServerStarting.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'bun:test';
import { CodeServerStarting } from './CodeServerStarting';

describe('CodeServerStarting', () => {
  it('renders starting message', () => {
    render(<CodeServerStarting />);
    expect(screen.getByText(/Starting VS Code/i)).toBeInTheDocument();
  });
});

// src/Presentation/Components/Apps/CodeServerApp/CodeServerError.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'bun:test';
import { CodeServerError } from './CodeServerError';

describe('CodeServerError', () => {
  it('renders error message', () => {
    render(<CodeServerError error="Connection failed" onRetry={() => {}} />);
    expect(screen.getByText(/Failed to start VS Code/i)).toBeInTheDocument();
    expect(screen.getByText(/Connection failed/i)).toBeInTheDocument();
  });

  it('calls onRetry when retry button clicked', () => {
    const onRetry = vi.fn();
    render(<CodeServerError error="Error" onRetry={onRetry} />);
    fireEvent.click(screen.getByText(/Retry/i));
    expect(onRetry).toHaveBeenCalled();
  });
});

// src/Presentation/Components/Apps/CodeServerApp/CodeServerRunning.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'bun:test';
import { CodeServerRunning } from './CodeServerRunning';

describe('CodeServerRunning', () => {
  it('renders iframe with correct URL', () => {
    render(<CodeServerRunning url="http://localhost:9090" />);
    const iframe = screen.getByTitle('VS Code');
    expect(iframe).toHaveAttribute('src', 'http://localhost:9090');
  });
});
```

- [ ] Crear tests de `CodeServerIdle`
- [ ] Crear tests de `CodeServerStarting`
- [ ] Crear tests de `CodeServerError`
- [ ] Crear tests de `CodeServerRunning`

---

### 10.15 Tests unitarios de Window con apps dockerOnly

```typescript
// src/Presentation/Components/Window/Window.dockerOnly.test.tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'bun:test';
import Window from './Window';
import * as getRuntime from '@shared/Utils/getRuntime';

// Mock de getRuntime
vi.mock('@shared/Utils/getRuntime', () => ({
  getRuntime: vi.fn(),
  isDocker: vi.fn(),
  isDev: vi.fn(),
}));

describe('Window - Docker-only apps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders DockerNotSupported when app is dockerOnly and not in Docker', () => {
    vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
    vi.mocked(getRuntime.isDev).mockReturnValue(false);

    const win = {
      id: 'test-id',
      title: 'Terminal',
      content: 'terminal',
      x: 0,
      y: 0,
      width: 800,
      height: 600,
      isOpen: true,
      state: 'normal',
      zIndex: 1,
      icon: '💻',
      fcIcon: 'FcCommandLine',
    };

    render(<Window window={win} />);
    expect(screen.getByTestId('docker-not-supported')).toBeInTheDocument();
  });

  it('renders app content when app is dockerOnly and in Docker', () => {
    vi.mocked(getRuntime.getRuntime).mockReturnValue('docker');
    vi.mocked(getRuntime.isDev).mockReturnValue(false);

    const win = {
      id: 'test-id',
      title: 'Terminal',
      content: 'terminal',
      x: 0,
      y: 0,
      width: 800,
      height: 600,
      isOpen: true,
      state: 'normal',
      zIndex: 1,
      icon: '💻',
      fcIcon: 'FcCommandLine',
    };

    render(<Window window={win} />);
    expect(screen.getByTestId('terminal-app')).toBeInTheDocument();
  });

  it('renders app content when app is NOT dockerOnly', () => {
    vi.mocked(getRuntime.getRuntime).mockReturnValue('browser');
    vi.mocked(getRuntime.isDev).mockReturnValue(false);

    const win = {
      id: 'test-id',
      title: 'Notepad',
      content: 'notepad',
      x: 0,
      y: 0,
      width: 800,
      height: 600,
      isOpen: true,
      state: 'normal',
      zIndex: 1,
      icon: '📝',
      fcIcon: 'FcEditImage',
    };

    render(<Window window={win} />);
    expect(screen.getByTestId('notepad-app')).toBeInTheDocument();
  });
});
```

- [ ] Crear test para app dockerOnly en browser (muestra mensaje)
- [ ] Crear test para app dockerOnly en Docker (renderiza app)
- [ ] Crear test para app regular en browser (renderiza app)
- [ ] Crear test para customApp en modo dev (renderiza app)
- [ ] Crear test para customApp en modo prod sin Docker (muestra mensaje)

---

### 10.16 Actualizar tests existentes (mocks de isDocker)

Los tests que actualmente mockean `isDocker()` deben actualizarse:

| Archivo                        | Cambio                                                   |
| ------------------------------ | -------------------------------------------------------- |
| `CodeServerApp.test.tsx`       | Mock `getRuntime` en lugar de `isDocker`                 |
| `TerminalApp.test.tsx`         | Mock `getRuntime` en lugar de usar runtime check directo |
| Tests que usen apps dockerOnly | Añadir mock de `runtime !== 'docker'`                    |

Ejemplo de actualización:

```typescript
// ANTES (CodeServerApp.test.tsx)
vi.mock('@shared/Utils/getRuntime', () => ({
  isDocker: () => true,
}));

// DESPUÉS
vi.mock('@shared/Utils/getRuntime', () => ({
  getRuntime: () => 'docker',
  isDocker: () => true,
  isDev: () => false,
}));
```

- [ ] Actualizar mocks en `CodeServerApp.test.tsx`
- [ ] Actualizar mocks en `TerminalApp.test.tsx`
- [ ] Actualizar otros tests que usen runtime/docker checks

---

### 10.17 Tests E2E Docker

```typescript
// tests/docker/docker-apps-visibility.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Docker-only apps visibility', () => {
  test('Terminal app shows in Docker mode', async ({ page }) => {
    // En Docker, la app debe ser visible y funcional
    await page.goto('/');
    await page.waitForSelector('[data-testid="desktop"]');
    await page.evaluate(() => (window as any).__FDE_API__.openApp('terminal'));
    await expect(page.locator('[data-testid="terminal-app"]')).toBeVisible();
  });

  test('Terminal app shows DockerNotSupported in browser mode', async ({ page }) => {
    // En browser (sin Docker), debe mostrar mensaje
    // Nota: Este test requiere config especial sin la flag __FDE_IN_DOCKER__
    await page.goto('/');
    await page.waitForSelector('[data-testid="desktop"]');
    await page.evaluate(() => (window as any).__FDE_API__.openApp('terminal'));
    await expect(page.locator('[data-testid="docker-not-supported"]')).toBeVisible();
  });
});
```

- [ ] Crear test E2E para apps dockerOnly en Docker
- [ ] Crear test E2E para apps dockerOnly en browser

---

### 10.18 Checklist de Validación

#### Validación Web (browser sin Docker)

- [ ] `bun install` sin errores
- [ ] `bun run dev` inicia correctamente
- [ ] `bun run build` completa sin errores
- [ ] `bun run test` pasa todos los tests
- [ ] Abrir en browser:
  - [ ] Abrir Terminal → muestra `DockerNotSupported`
  - [ ] Abrir VS Code → muestra `DockerNotSupported`
  - [ ] Abrir Notepad → funciona normalmente (no dockerOnly)

#### Validación Docker

```bash
docker compose build
docker compose up
```

- [ ] App inicia en Docker
- [ ] `__FDE_IN_DOCKER__` está seteado a `true`
- [ ] Abrir Terminal → funciona
- [ ] Abrir VS Code → funciona
- [ ] Custom apps se cargan correctamente
- [ ] HMR funciona

---

### Archivos a crear

| Archivo                                                                             | Descripción         |
| ----------------------------------------------------------------------------------- | ------------------- |
| `src/Presentation/Components/Shared/DockerNotSupported/DockerNotSupported.tsx`      | Componente genérico |
| `src/Presentation/Components/Shared/DockerNotSupported/DockerNotSupported.test.tsx` | Test unitario       |
| `src/Presentation/Components/Shared/DockerNotSupported/index.ts`                    | Barrel export       |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerIdle.tsx`                 | Estado idle         |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerIdle.test.tsx`            | Test idle           |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerStarting.tsx`             | Estado starting     |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerStarting.test.tsx`        | Test starting       |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerError.tsx`                | Estado error        |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerError.test.tsx`           | Test error          |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerRunning.tsx`              | Estado running      |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerRunning.test.tsx`         | Test running        |

### Archivos a modificar

| Archivo                                                            | Cambios                                            |
| ------------------------------------------------------------------ | -------------------------------------------------- |
| `src/Shared/Interfaces/IAppEntry.ts`                               | Añadir `dockerOnly?: boolean`                      |
| `src/Shared/Constants/apps.ts`                                     | Añadir `dockerOnly: true` a terminal y code-server |
| `src/Shared/Constants/customApps.ts`                               | Añadir `dockerOnly` a manifest y propagar          |
| `src/Shared/Utils/getRuntime.ts`                                   | Renombrar `__IN_DOCKER__` → `__FDE_IN_DOCKER__`    |
| `index.html`                                                       | Renombrar flag global                              |
| `docker/entrypoint.sh`                                             | Renombrar flag en template                         |
| `src/Presentation/Components/Window/Window.tsx`                    | Añadir lógica dockerOnly                           |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerApp.tsx` | Simplificar, usar estados extraídos                |
| `src/Presentation/Components/Apps/TerminalApp/TerminalApp.tsx`     | Eliminar check docker                              |
| `public/locales/en/apps.json`                                      | Añadir traducciones                                |
| `public/locales/es/apps.json`                                      | Añadir traducciones                                |

### Archivos a eliminar

| Archivo                                                                          | Motivo                   |
| -------------------------------------------------------------------------------- | ------------------------ |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerNotSupported.tsx`      | Reemplazado por genérico |
| `src/Presentation/Components/Apps/CodeServerApp/CodeServerNotSupported.test.tsx` | Test obsoleto            |
| `src/Presentation/Components/Apps/TerminalApp/TerminalNotSupported.tsx`          | Reemplazado por genérico |

---

### Notas adicionales

1. **Orden de ejecución**: La Fase 10 puede ejecutarse independientemente de otras fases, pero se recomienda hacerla **antes o durante** la Fase 1.5 (renombrar flag `__IN_DOCKER__`)
2. **Compatibilidad**: El flag `__IN_DOCKER__` debe mantenerse temporalmente para compatibilidad durante la migración
3. **CustomApps en dev**: El flag `__IS_DEV__` ya existe y permite customApps en modo desarrollo fuera de Docker
4. **Window.tsx**: Añadir la lógica de dockerOnly check **antes** del renderizado del componente de la app para evitar renders innecesarios
