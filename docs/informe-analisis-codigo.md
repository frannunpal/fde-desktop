# Informe de Análisis de Código: Código Muerto, Tests Innecesarios y Patrones Repetidos

**Fecha:** 2026-03-13  
**Proyecto:** fran-desktop  
**Alcance:** Análisis completo de la base de código

---

## Resumen Ejecutivo

| Categoría                         | Elementos Encontrados | Riesgo Total | Acción Recomendada            |
| --------------------------------- | --------------------- | ------------ | ----------------------------- |
| Código muerto crítico             | 6 archivos completos  | Bajo         | Eliminar completamente        |
| Constantes no usadas              | 10 constantes         | Bajo         | Eliminar                      |
| Funciones no usadas               | 8 funciones           | Bajo-Medio   | Eliminar con precaución       |
| Tests innecesarios                | 15+ tests             | Bajo         | Consolidar o eliminar         |
| Patrones repetidos en stores      | 4 stores similares    | Medio        | Refactorizar con factory      |
| Patrones repetidos en hooks       | 12 patrones           | Medio        | Extraer a hooks genéricos     |
| Patrones repetidos en componentes | 14 patrones           | Medio        | Crear componentes compartidos |

**Líneas de código recuperables estimadas:** ~500-800 líneas

---

## 1. CÓDIGO MUERTO

### 1.1 Archivos Completamente No Utilizados

#### 🔴 CRÍTICO: `src/Presentation/Store/fsInitFlag.ts`

| Aspecto                   | Detalle                                            |
| ------------------------- | -------------------------------------------------- |
| **Estado**                | TODO EL ARCHIVO sin uso en producción              |
| **Imports**               | 0 imports en código de producción                  |
| **Tests**                 | `fsInitFlag.test.ts` existe y pasa                 |
| **Riesgo de eliminación** | ⚠️ **MEDIO** - Puede ser funcionalidad planificada |

**Exports no usados:**

- `getFsInitStarted()`
- `setFsInitStarted()`
- `resetFsInitFlag()`

**Análisis:** El archivo define flags para inicialización del sistema de archivos. Aunque tiene tests, no se integra en ningún componente. Posiblemente fue reemplazado por otra solución.

**Recomendación:**

- Verificar si estaba planificado para uso futuro
- Si no hay planes, **eliminar archivo + test**

**Acción sugerida:**

```bash
# Verificar commits recientes para entender contexto
git log --oneline src/Presentation/Store/fsInitFlag.ts
git log --oneline src/Presentation/Store/fsInitFlag.test.ts
```

---

#### 🔴 `src/Presentation/Hooks/useI18n.ts`

| Aspecto                   | Detalle                                       |
| ------------------------- | --------------------------------------------- |
| **Estado**                | Exportado pero nunca importado en producción  |
| **Imports producción**    | 0                                             |
| **Tests**                 | `useI18n.test.ts` con 4 tests                 |
| **Alternativa existente** | `useLanguageSync` + `useTranslation` directos |

**Análisis:** El hook ofrece `changeLanguage` pero:

1. `useLanguageSync` ya sincroniza idioma
2. Los componentes usan `useTranslation` directamente

**Riesgo de eliminación:** ⚠️ **MEDIO-ALTO**

Posibles razones para existir:

- Hook de conveniencia planificado
- Refactor inacabado
- Documentación de patrón futuro

**Recomendación:**

- Si hay planes de usarlo: mantener
- Si no: **eliminar archivo + test**

---

#### 🔴 `src/Shared/Testing/Utils/launcherHelpers.ts`

| Aspecto               | Detalle                                    |
| --------------------- | ------------------------------------------ |
| **Exports**           | 6 funciones helper para Playwright         |
| **Uso en producción** | 0                                          |
| **Uso en tests**      | 0                                          |
| **Uso en E2E**        | 0 (el proyecto no tiene tests E2E activos) |

**Funciones no usadas:**

- `openLauncher()`
- `closeLauncher()`
- `openAppFromLauncher()`
- `searchInLauncher()`
- `clearLauncherSearch()`
- `getVisibleAppsInLauncher()`

**Riesgo de eliminación:** ✅ **BAJO** - Código preparado para tests E2E que no existen

**Recomendación:**

- Si se planifican tests E2E: mantener
- Si no: **eliminar completamente**

---

#### 🔴 `src/Shared/Testing/__mocks__/IWindowManager.mock.ts`

| Aspecto    | Detalle                   |
| ---------- | ------------------------- |
| **Export** | `createMockWindowManager` |
| **Uso**    | 0 imports                 |
| **Riesgo** | ✅ BAJO                   |

**Recomendación:** **Eliminar directamente**

---

#### 🔴 `src/Shared/Testing/Utils/mockFactories.ts`

| Aspecto               | Detalle     |
| --------------------- | ----------- |
| **Exports no usados** | 5 funciones |
| **Riesgo**            | ✅ BAJO     |

**Funciones:**

- `createAsyncMock()`
- `createRejectedMock()`
- `createObjectMock()`
- `createMockStore()`
- `createMockFetch()`

**Recomendación:** **Eliminar todo el archivo**

---

#### 🔴 `src/Shared/Testing/Utils/testHelpers.ts`

| Aspecto               | Detalle     |
| --------------------- | ----------- |
| **Exports no usados** | 4 funciones |
| **Riesgo**            | ✅ BAJO     |

**Funciones:**

- `setTestState()`
- `createTestFileState()`
- `createTestFolderState()`
- `createDefaultTestState()`

**Recomendación:** **Eliminar todo el archivo**

---

### 1.2 Constantes Definidas Pero Nunca Importadas

| Constante                    | Archivo              | Línea | Riesgo   | Acción                           |
| ---------------------------- | -------------------- | ----- | -------- | -------------------------------- |
| `DESKTOP_APPS`               | `appIds.ts`          | 22    | ⚠️ MEDIO | Verificar duplicado en `apps.ts` |
| `TASKBAR_HEIGHT_WITH_MARGIN` | `layout.ts`          | 7     | ✅ BAJO  | Eliminar                         |
| `TASKBAR_DEFAULT_POSITION`   | `layout.ts`          | 11    | ✅ BAJO  | Eliminar                         |
| `TaskbarPosition`            | `layout.ts`          | 10    | ✅ BAJO  | Eliminar tipo                    |
| `DEFAULT_LAUNCHER_FOLDERS`   | `launcherFolders.ts` | 42    | ⚠️ ALTO  | **USADO en desktopStore.ts**     |
| `DEFAULT_ICON_COLOR`         | `themeColors.ts`     | 20    | ✅ BAJO  | Eliminar                         |
| `DOS_BUNDLE_MIME_TYPES`      | `IDosEmulator.ts`    | 34    | ⚠️ MEDIO | Verificar uso                    |
| `DOS_BUNDLE_EXTENSIONS`      | `IDosEmulator.ts`    | 40    | ⚠️ MEDIO | Verificar uso                    |

#### ⚠️ Análisis Detallado:

**`DEFAULT_LAUNCHER_FOLDERS`:**

```
❌ ENCONTRADO EN USO:
- desktopStore.ts:10 (import)
- desktopStore.ts:586 (persistencia)
- desktopStore.ts:676 (merge)
```

**ACCIÓN:** ✅ **NO ELIMINAR** - Está en uso activo

**`DOS_BUNDLE_MIME_TYPES` y `DOS_BUNDLE_EXTENSIONS`:**

```
❌ ENCONTRADO EN USO:
- DosEmulatorApp.tsx:10 (import)
- DosEmulatorApp.tsx:13 (uso)
```

**ACCIÓN:** ✅ **NO ELIMINAR** - Están en uso

**`DESKTOP_APPS`:**

```
⚠️ CONFUSIÓN:
- appIds.ts:22 lo define (NO USADO)
- apps.ts define DESKTOP_APPS_ORDER (USADO)
- DesktopArea.stories.tsx define local DESKTOP_APPS (STORYBOOK)
```

**ACCIÓN:** ⚠️ Investigar si `appIds.ts:DESKTOP_APPS` y `apps.ts:DESKTOP_APPS_ORDER` deberían unificarse

---

### 1.3 Funciones Exportadas Pero No Usadas

| Función                            | Archivo                  | Línea | Riesgo   | Acción                    |
| ---------------------------------- | ------------------------ | ----- | -------- | ------------------------- |
| `getLanguageName()`                | `i18n.ts`                | 35    | ✅ BAJO  | Eliminar                  |
| `getLanguageFlag()`                | `i18n.ts`                | 37    | ✅ BAJO  | Eliminar                  |
| `isJsDosLoaded()`                  | `jsDosLoader.ts`         | 62    | ✅ BAJO  | Eliminar                  |
| `clearFileSystemOnly()`            | `desktopStore.ts`        | 32    | ✅ BAJO  | Eliminar                  |
| `createPredefinedLauncherFolder()` | `LauncherFolder.ts`      | 30    | ⚠️ MEDIO | Solo usado en tests       |
| `registerAppFileHandler()`         | `getAppIdForMime.ts`     | 11    | ⚠️ ALTO  | Verificar uso             |
| `setOnSave()`                      | `closeModalStore.ts`     | 33    | ⚠️ MEDIO | Solo en store definition  |
| `setOnDiscard()`                   | `closeModalStore.ts`     | 35    | ⚠️ MEDIO | Solo en store definition  |
| `getFourRandomColors()`            | `getFourRandomColors.ts` | 3     | ✅ BAJO  | ⚠️ USADO en AppEmptyState |
| `resetFsInitFlag()`                | `fsInitFlag.ts`          | N/A   | ✅ BAJO  | Eliminar con archivo      |

#### ⚠️ Análisis Detallado:

**`registerAppFileHandler()`:**

```
❌ ENCONTRADO EN USO:
- getAppIdForMime.ts:26,32,38,48 (auto-registro de handlers)
- getAppIdForMime.test.ts (tests)
- FilesApp.contentData.test.ts (documentación)
```

**ACCIÓN:** ✅ **NO ELIMINAR** - Parte del patrón de registro de handlers

**`getFourRandomColors()`:**

```
❌ ENCONTRADO EN USO:
- AppEmptyState.tsx:4 (import)
- AppEmptyState.tsx:6 (uso)
```

**ACCIÓN:** ✅ **NO ELIMINAR** - Está en uso

**`createPredefinedLauncherFolder()`:**

```
✅ SOLO EN TESTS:
- LauncherFolder.test.ts (4 usos)
```

**ACCIÓN:** Mantener para tests, o mover a test utils

**`setOnSave()` y `setOnDiscard()` en closeModalStore:**

```
⚠️ ANÁLISIS:
- Definidas en líneas 13-14, 33-35
- NUNCA llamadas externamente
- openModal() establece ambos valores directamente
```

**ACCIÓN:** ⚠️ **Evaluar eliminación** - `openModal` ya establece los valores, los setters son redundantes. Pero verificar si hay código que los llama indirectamente.

**`fileCurrentFolderId` en desktopStore:**

```
❌ ENCONTRADO EN USO ACTIVO:
- desktopStore.ts:364,367 (definición)
- IDesktopState.ts:64 (interfaz)
- App.tsx:35,122,171 (3 usos activos)
- FilesApp.test.tsx:82,84,111,114 (tests)
```

**ACCIÓN:** ✅ **NO ELIMINAR** - Uso activo en App.tsx

---

### 1.4 Testing Utils No Usadas

| Archivo                | Función                        | Riesgo                    |
| ---------------------- | ------------------------------ | ------------------------- |
| `testFactories.ts`     | `createTimestamps()`           | ✅ BAJO                   |
| `testTypes.ts`         | `TestDesktopState`             | ✅ BAJO                   |
| `testTypes.ts`         | `CreateTestFileStateOptions`   | ✅ BAJO                   |
| `testTypes.ts`         | `CreateTestFolderStateOptions` | ✅ BAJO                   |
| `i18n.mock.ts`         | `createI18nMock()`             | ✅ BAJO                   |
| `localStorage.mock.ts` | `createLocalStorageMock()`     | ✅ BAJO                   |
| `resetDesktopStore.ts` | `resetDesktopStore()`          | ⚠️ VERIFICAR USO EN TESTS |
| `makeWindowEntity.ts`  | `createMockWindowEntity()`     | ❌ USADO EN TESTS         |
| `makeWindowInput.ts`   | `makeWindowInput()`            | ⚠️ VERIFICAR              |

**Análisis de `createMockWindowEntity`:**

```
❌ USADO EN TESTS:
- SettingsApp.test.tsx
- MenuEditApp.test.tsx
- NotesApp.test.tsx
- ImageViewerApp.test.tsx
- PdfApp.test.tsx
- ... (múltiples archivos)
```

**ACCIÓN:** ✅ **NO ELIMINAR** - Uso extensivo en tests

---

## 2. TESTS INNECESARIOS

### 2.1 Tests Triviales (Solo "renderiza sin crash")

| Archivo               | Tests afectados | Impacto  |
| --------------------- | --------------- | -------- |
| `WelcomeApp.test.tsx` | 6 tests         | ⚠️ MEDIO |

**Tests triviales identificados:**

- `it('renders hero section with profile name')`
- `it('renders skills section')`
- `it('renders languages section')`
- `it('renders tech stack section')`
- `it('renders experience section')`
- `it('renders experience cards')`
- `it('renders tech tags')`

**Problema:** Testean que contenido estático se renderiza, no comportamiento.
**Valor:** Detectar typos en labels, pero mantenimiento costo/alto.
**Recomendación:** Consolidar en 1-2 tests de integración, o eliminar.

---

### 2.2 Tests con Mock Excesivo

| Archivo                | Problema                                   | Acción                    |
| ---------------------- | ------------------------------------------ | ------------------------- |
| `AppRegistry.test.tsx` | Mockea TODOS los mods, no testea nada real | ⚠️ Evaluar eliminar       |
| `useJsDos.test.ts`     | Mockea adapter completo                    | ⚠️ Refactor a integración |
| `GithubApp.test.tsx`   | Testea `window.open` hardcodeado           | ✅ Eliminar               |
| `LinkedinApp.test.tsx` | Testea `window.open` hardcodeado           | ✅ Eliminar               |

**`AppRegistry.test.tsx` - Análisis:**

```typescript
// El test mockea 15+ módulos y solo verifica que existe un objeto
vi.mock('@presentation/Components/Apps/CalendarApp/CalendarApp', () => ({
  default: vi.fn(() => null),
}));
// ... 15 mocks más
```

**Problema:** No testea que los componentes reales se importen correctamente. Testea el mock, no el código.
**Acción recomendada:** Reemplazar con test de integración simple o eliminar.

---

### 2.3 Patrones de Test Duplicados

**Test de `useCloseInterceptor` duplicado en 3 archivos:**

| Archivo                | Líneas  | Descripción       |
| ---------------------- | ------- | ----------------- |
| `SettingsApp.test.tsx` | 157-216 | 4 tests idénticos |
| `MenuEditApp.test.tsx` | 122-216 | 5 tests idénticos |
| `NotesApp.test.tsx`    | 615-680 | 4 tests idénticos |

**Tests duplicados:**

1. "should register a close interceptor on mount"
2. "should return false from interceptor when X has unsaved changes"
3. "should revert to snapshot when onDiscard is called"
4. (Variaciones de onSave)

**Impacto:** ~200 líneas de código duplicado

**Recomendación:**

```typescript
// Crear: src/Shared/Testing/Utils/testCloseInterceptor.ts
export function testCloseInterceptor({
  appName,
  renderApp,
  makeDirty,
  getSavedState,
  resetState,
}: TestCloseInterceptorOptions) {
  describe('useCloseInterceptor integration', () => {
    // tests compartidos
  });
}
```

---

### 2.4 Tests de Utility Functions (Meta-tests)

| Archivo                    | Descripción              | Acción            |
| -------------------------- | ------------------------ | ----------------- |
| `makeWindowEntity.test.ts` | Testea helper de testing | ⚠️ Baja prioridad |

**Análisis:** Testear helpers de testing es válido pero de segunda prioridad.

---

## 3. PATRONES REPETIDOS (VIOLACIONES DRY)

### 3.1 Stores con Estado por Ventana (ALTO IMPACTO)

**4 stores con patrón casi idéntico:**

| Store                 | Líneas duplicadas | Propósito                                   |
| --------------------- | ----------------- | ------------------------------------------- |
| `menuEditStore.ts`    | 58 líneas         | `isDirty`, `snapshot`                       |
| `settingsAppStore.ts` | 43 líneas         | `isDirty`                                   |
| `notesStore.ts`       | 43 líneas         | `isDirty`                                   |
| `imageViewerStore.ts` | 96 líneas         | `userZoom`, `calculatedZoom`, `fitToWindow` |

**Código duplicado (ejemplo):**

```typescript
// settingsAppStore.ts:24-32
setIsDirty: (windowId, isDirty) => {
  const currentIsDirty = get().states[windowId]?.isDirty ?? false;
  if (currentIsDirty === isDirty) return;
  set(s => ({
    states: {
      ...s.states,
      [windowId]: { ...(s.states[windowId] ?? DEFAULT_STATE), isDirty },
    },
  }));
},

// notesStore.ts:24-32 - ¡IDÉNTICO!
setIsDirty: (windowId, isDirty) => {
  const currentIsDirty = get().states[windowId]?.isDirty ?? false;
  if (currentIsDirty === isDirty) return;
  set(s => ({
    states: {
      ...s.states,
      [windowId]: { ...(s.states[windowId] ?? DEFAULT_STATE), isDirty },
    },
  }));
},
```

**Impacto:** ~240 líneas duplicadas

**Solución propuesta:**

```typescript
// src/Presentation/Store/factories/createWindowStateStore.ts
import { create, StateCreator } from 'zustand';

interface WindowStateActions<T> {
  getState: (id: string) => T;
  setState: (id: string, updates: Partial<T>) => void;
  reset: (id: string) => void;
}

export function createWindowStateStore<T extends object>(defaultState: T) {
  return create<
    {
      states: Record<string, T>;
    } & WindowStateActions<T>
  >((set, get) => ({
    states: {},
    getState: id => get().states[id] ?? defaultState,
    setState: (id, updates) =>
      set(s => ({
        states: {
          ...s.states,
          [id]: { ...(s.states[id] ?? defaultState), ...updates },
        },
      })),
    reset: id =>
      set(s => ({
        states: { ...s.states, [id]: defaultState },
      })),
  }));
}

// Uso en settingsAppStore.ts:
const useSettingsAppStoreBase = createWindowStateStore({ isDirty: false });

export const useIsDirty = (windowId: string) =>
  useSettingsAppStoreBase(s => s.states[windowId]?.isDirty ?? false);
```

**Archivos a modificar:**

1. Crear `src/Presentation/Store/factories/createWindowStateStore.ts`
2. Refactorizar `settingsAppStore.ts`
3. Refactorizar `notesStore.ts`
4. Refactorizar `menuEditStore.ts`
5. Refactorizar `imageViewerStore.ts`

**Riesgo:** ⚠️ **MEDIO** - Cambio arquitectural que afecta persistencia

**Tests afectados:**

- `settingsAppStore.test.ts` (si existe)
- `notesStore.test.ts` (si existe)
- `menuEditStore.test.ts` (si existe)
- `imageViewerStore.test.ts` (si existe)
- `SettingsApp.test.tsx`
- `NotesApp.test.tsx`
- `MenuEditApp.test.tsx`
- `ImageViewerApp.test.tsx`

---

### 3.2 Patrones en Hooks (MEDIO IMPACTO)

#### a) `useLatestRef` Pattern (2 ocurrencias)

**Archivos:**

- `useCloseInterceptor.tsx:37-52`
- `useIsDirty.ts:25-29`

```typescript
// Patrón repetido:
const callbackRef = useRef(callback);
useEffect(() => {
  callbackRef.current = callback;
}, [callback]);
```

**Hook propuesto:**

```typescript
// src/Presentation/Hooks/useLatestRef.ts
export function useLatestRef<T>(value: T): React.MutableRefObject<T> {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}
```

**Impacto:** ~15 líneas recuperables

---

#### b) `useWindowEvent` Pattern (3 ocurrencias)

**Archivos:**

- `useDeviceDetection.ts:62-69`
- `useAdaptiveDimensions.ts:42-45`
- `useSystemTheme.ts:14-30`

```typescript
// Patrón repetido:
useEffect(() => {
  window.addEventListener('resize', handler);
  return () => window.removeEventListener('resize', handler);
}, [handler]);
```

**Hook propuesto:**

```typescript
// src/Presentation/Hooks/useWindowEvent.ts
export function useWindowEvent<K extends keyof WindowEventMap>(
  eventName: K,
  handler: (event: WindowEventMap[K]) => void,
): void {
  const handlerRef = useLatestRef(handler);
  useEffect(() => {
    const listener = (e: WindowEventMap[K]) => handlerRef.current(e);
    window.addEventListener(eventName, listener);
    return () => window.removeEventListener(eventName, listener);
  }, [eventName]);
}
```

**Impacto:** ~30 líneas recuperables

---

#### c) `useToggleState` Pattern (1 ocurrencia, pero útil)

**Archivos:**

- `useContextMenu.ts:14-35`

```typescript
// Patrón actual:
const [opened, setOpened] = useState(false);
const open = useCallback(() => setOpened(true), []);
const close = useCallback(() => setOpened(false), []);
```

**Hook propuesto:**

```typescript
// src/Presentation/Hooks/useToggleState.ts
export function useToggleState(initial = false) {
  const [isOpen, setIsOpen] = useState(initial);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen(prev => !prev), []);
  return { isOpen, open, close, toggle };
}
```

**Impacto:** Reutilizable en múltiples componentes futuros

---

#### d) `useAsyncEffect` Pattern (2 ocurrencias)

**Archivos:**

- `useResolvedUrl.ts:9-31`
- `useDynamicIcon.ts:10-38`

```typescript
// Patrón repetido:
useEffect(() => {
  if (!condition) return;
  let cancelled = false;
  const doAsync = async () => {
    try {
      const result = await asyncOperation();
      if (!cancelled) setState(result);
    } catch {
      /* ... */
    }
  };
  doAsync();
  return () => {
    cancelled = true;
  };
}, [deps]);
```

**Impacto:** ~50 líneas recuperables

---

#### e) Context Null Check Pattern (2 ocurrencias)

**Archivos:**

- `useWindowButtonRegistry.tsx:34-38`
- `useDragDropState.ts:5-10`

```typescript
// Patrón repetido:
const ctx = useContext(SomeContext);
if (!ctx) throw new Error('useX must be within Provider');
return ctx;
```

**Factory propuesto:**

```typescript
// src/Presentation/Hooks/utils/createContextHook.ts
export function createContextHook<T>(Context: React.Context<T | null>, hookName: string): () => T {
  return (): T => {
    const ctx = useContext(Context);
    if (!ctx) throw new Error(`${hookName} must be within Provider`);
    return ctx;
  };
}
```

---

### 3.3 Patrones en Componentes (MEDIO IMPACTO)

#### a) MenuBar Factory Pattern (5 componentes similares)

**Archivos:**

- `SettingsMenuBar.tsx`
- `NotesMenuBar.tsx`
- `ImageViewerMenuBar.tsx`
- `PdfMenuBar.tsx`
- `MenuEditMenuBar.tsx`

```typescript
// Patrón repetido:
const XxxMenuBar: FC<MenuBarComponentProps> = ({ windowId, contentData, onExit }) => {
  const elements = useXxxMenuBarElements({ windowId, contentData, onExit });
  return <AppMenuBar elements={elements} />;
};
```

**Factory propuesto:**

```typescript
// src/Presentation/Components/Shared/AppMenuBar/createMenuBar.ts
export function createMenuBar(
  useElements: (props: MenuBarProps) => AppMenuElement[]
) {
  return memo(({ windowId, contentData, onExit }: MenuBarComponentProps) => {
    const elements = useElements({ windowId, contentData, onExit });
    return <AppMenuBar elements={elements} />;
  });
}
```

**Impacto:** ~40 líneas recuperables

---

#### b) EmptyState Component Pattern (5+ ocurrencias)

**Archivos:**

- `FileList.tsx:48-56`
- `FolderGrid.tsx:29-36`
- `FilePickerApp.tsx:93-100`
- `Launcher.tsx:285-291`
- `Taskbar.tsx:153-156`

```tsx
// Patrón repetido:
if (items.length === 0) {
  return (
    <div className={classes.empty}>
      <Text size="sm" c="dimmed">
        {message}
      </Text>
    </div>
  );
}
```

**Componente propuesto:**

```tsx
// src/Presentation/Components/Shared/EmptyState/EmptyState.tsx
interface EmptyStateProps {
  message: string;
  className?: string;
}

export const EmptyState: FC<EmptyStateProps> = ({ message, className }) => (
  <div className={className}>
    <Text size="sm" c="dimmed">
      {message}
    </Text>
  </div>
);
```

---

#### c) ConfirmModal Pattern (3+ ocurrencias)

**Archivos:**

- `CreateItemContextMenu.tsx:292-319`
- `CreateItemContextMenu.tsx:320-348`
- `NotesApp.tsx` (modal de guardar)

```tsx
// Patrón repetido:
<Modal opened={opened} onClose={onClose} title={...} centered size="sm">
  <Text size="sm" mb="md">{message}</Text>
  <Group justify="flex-end">
    <Button variant="default" size="sm" onClick={onCancel}>Cancel</Button>
    <Button size="sm" onClick={onConfirm}>OK</Button>
  </Group>
</Modal>
```

**Componente propuesto:**

```tsx
// src/Presentation/Components/Shared/ConfirmModal/ConfirmModal.tsx
interface ConfirmModalProps {
  opened: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmColor?: string;
}
```

---

#### d) Icon Props Pattern (4+ ocurrencias)

**Archivos:**

- `AppMenuBar.tsx:8`
- `TaskbarContextMenu.tsx:33`
- `CreateItemApp.tsx:21`
- `DosEmulatorApp.tsx:15`

```typescript
// Patrón repetido:
{ size: 14, style: { display: 'block' } }
{ size: 16, style: { display: 'block' } }
```

**Constantes propuestas:**

```typescript
// src/Shared/Constants/iconProps.ts
export const ICON_PROPS_SM = { size: 14, style: { display: 'block' } };
export const ICON_PROPS_MD = { size: 16, style: { display: 'block' } };
export const ICON_PROPS_LG = { size: 20, style: { display: 'block' } };
```

---

#### e) Picker Layout Pattern (3 variantes)

**Archivos:**

- `FilePickerApp.tsx:78-143`
- `FileSaveApp.tsx:218-241`
- `FolderPickerApp.tsx:301-345`

**Estructura compartida:**

- Breadcrumbs arriba
- Sidebar izquierda
- Contenido principal
- Barra de acciones abajo

**Impacto:** ~100 líneas recuperables con componente `PickerLayout`

---

## 4. RESUMEN DE ACCIONES RECOMENDADAS

### 🔴 Prioridad ALTA (Impacto significativo, bajo riesgo)

| #   | Acción                                             | Archivos | Líneas ahorradas | Riesgo   |
| --- | -------------------------------------------------- | -------- | ---------------- | -------- |
| 1   | Eliminar `fsInitFlag.ts` + test                    | 2        | ~25              | ✅ BAJO  |
| 2   | Eliminar `mockFactories.ts`                        | 1        | ~50              | ✅ BAJO  |
| 3   | Eliminar `testHelpers.ts`                          | 1        | ~70              | ✅ BAJO  |
| 4   | Eliminar `IWindowManager.mock.ts`                  | 1        | ~20              | ✅ BAJO  |
| 5   | Eliminar constantes `layout.ts` no usadas          | 1        | ~10              | ✅ BAJO  |
| 6   | Eliminar `useI18n.ts` + test (si no planeado)      | 2        | ~60              | ⚠️ MEDIO |
| 7   | Eliminar tests triviales de WelcomeApp             | 1        | ~40              | ✅ BAJO  |
| 8   | Eliminar `launcherHelpers.ts` (si no E2E planeado) | 1        | ~70              | ✅ BAJO  |

**Total aprox:** ~345 líneas

---

### 🟡 Prioridad MEDIA (Impacto arquitectural, riesgo moderado)

| #   | Acción                                                           | Complejidad | Líneas ahorradas | Tests afectados |
| --- | ---------------------------------------------------------------- | ----------- | ---------------- | --------------- |
| 1   | Crear `createWindowStateStore()` factory                         | MEDIA       | ~150             | 4-8 archivos    |
| 2   | Crear `useLatestRef()` hook                                      | BAJA        | ~15              | 2 archivos      |
| 3   | Crear `useWindowEvent()` hook                                    | BAJA        | ~30              | 3 archivos      |
| 4   | Crear `useToggleState()` hook                                    | BAJA        | ~10              | 1 archivo       |
| 5   | Crear `useAsyncEffect()` hook                                    | MEDIA       | ~50              | 2 archivos      |
| 6   | Crear `EmptyState` component                                     | BAJA        | ~25              | 5+ archivos     |
| 7   | Crear `ConfirmModal` component                                   | BAJA        | ~40              | 3+ archivos     |
| 8   | Extraer tests de useCloseInterceptor a utilidad compartida       | BAJA        | ~150             | 3 archivos      |
| 9   | Eliminar funciones `setOnSave`/`setOnDiscard` de closeModalStore | BAJA        | ~10              | 0-1 archivos    |

**Total aprox:** ~480 líneas

---

### 🟢 Prioridad BAJA (Mejoras incrementales, bajo impacto)

| #   | Acción                                                    | Complejidad | Líneas ahorradas |
| --- | --------------------------------------------------------- | ----------- | ---------------- |
| 1   | Crear constantes `ICON_PROPS_SM/MD/LG`                    | BAJA        | ~15              |
| 2   | Unificar `DESKTOP_APPS` vs `DESKTOP_APPS_ORDER`           | BAJA        | ~10              |
| 3   | Crear `PickerLayout` component                            | MEDIA       | ~100             |
| 4   | Crear `createMenuBar()` factory                           | MEDIA       | ~40              |
| 5   | Eliminar `createPredefinedLauncherFolder` (mover a tests) | BAJA        | ~15              |
| 6   | Consolidar tests triviales en WelcomeApp                  | BAJA        | ~30              |

**Total aprox:** ~210 líneas

---

## 5. PLAN DE IMPLEMENTACIÓN SUGERIDO

### Fase 1: Limpieza de código muerto (Bajo riesgo)

```bash
# 1. Eliminar archivos completamente no usados
rm src/Presentation/Store/fsInitFlag.ts
rm src/Presentation/Store/fsInitFlag.test.ts
rm src/Shared/Testing/Utils/mockFactories.ts
rm src/Shared/Testing/Utils/testHelpers.ts
rm src/Shared/Testing/__mocks__/IWindowManager.mock.ts
rm src/Shared/Testing/Utils/launcherHelpers.ts  # si no hay E2E

# 2. Eliminar constantes no usadas de layout.ts
# Editar archivo y eliminar TASKBAR_HEIGHT_WITH_MARGIN, TASKBAR_DEFAULT_POSITION, TaskbarPosition

# 3. Eliminar funciones no usadas
# Editar i18n.ts: eliminar getLanguageName, getLanguageFlag
# Editar jsDosLoader.ts: eliminar isJsDosLoaded
# Editar desktopStore.ts: eliminar clearFileSystemOnly
# Editar closeModalStore.ts: eliminar setOnSave, setOnDiscard

# 4. Correr tests
bun run test
```

### Fase 2: Refactorización de stores (Impacto arquitectural)

```bash
# 1. Crear factory
src/Presentation/Store/factories/createWindowStateStore.ts

# 2. Refactorizar stores uno por uno
# - settingsAppStore.ts
# - notesStore.ts
# - menuEditStore.ts
# - imageViewerStore.ts

# 3. Actualizar tests después de cada refactor
```

### Fase 3: Extracción de hooks y componentes

```bash
# 1. Crear hooks genéricos
src/Presentation/Hooks/useLatestRef.ts
src/Presentation/Hooks/useWindowEvent.ts
src/Presentation/Hooks/useToggleState.ts
src/Presentation/Hooks/useAsyncEffect.ts

# 2. Crear componentes compartidos
src/Presentation/Components/Shared/EmptyState/EmptyState.tsx
src/Presentation/Components/Shared/ConfirmModal/ConfirmModal.tsx

# 3. Actualizar imports en componentes existentes
```

### Fase 4: Consolidación de tests

```bash
# 1. Crear utilidad de test compartida
src/Shared/Testing/Utils/testCloseInterceptor.ts

# 2. Consolidar tests de WelcomeApp
# Reducir de 7 tests triviales a 2 tests de integración

# 3. Evaluar eliminación de AppRegistry.test.tsx
```

---

## 6. MÉTRICAS DE IMPACTO ESTIMADAS

| Métrica                   | Antes | Después     | Mejora             |
| ------------------------- | ----- | ----------- | ------------------ |
| Líneas de código          | ~X    | ~X-1000     | ~1000 líneas menos |
| Archivos de código muerto | 8     | 0           | -8 archivos        |
| Stores duplicados         | 4     | 1 (factory) | -75% duplicación   |
| Tests triviales           | 15+   | 5           | -67%               |
| Patrones sin reutilizar   | 14    | 5           | -64%               |

---

## 7. RIESGOS IDENTIFICADOS

| Riesgo                                         | Probabilidad | Mitigación                                        |
| ---------------------------------------------- | ------------ | ------------------------------------------------- |
| Romper funcionalidad al eliminar código muerto | BAJA         | Correr tests + revisar git log                    |
| Romper tests al refactorizar stores            | MEDIA        | Refactorizar uno a uno + tests incrementales      |
| Introducir bugs en hooks genéricos             | MEDIA        | Tests exhaustivos para cada hook nuevo            |
| Pérdida de documentación implícita             | BAJA         | Asegurar que comentarios importantes se preserven |

---

## 8. CONCLUSIONES

1. **Código muerto confirmado:** ~8 archivos y 10+ constantes/funciones pueden eliminarse con bajo riesgo.

2. **Patrón de stores duplicado:** La mayor oportunidad de refactoring está en los 4 stores con estado por ventana. Unificar con factory ahorraría ~150 líneas.

3. **Tests innecesarios:** ~15 tests triviales pueden eliminarse o consolidarse, ahorrando tiempo de mantenimiento.

4. **Patrones de componentes/hooks:** ~14 patrones pueden extraerse a componentes/hooks compartidos, reduciendo duplicación y mejorando mantenibilidad.

5. **Riesgo total del refactor:** BAJO a MEDIO. La mayoría de cambios son eliminaciones limpias o extracciones con poca dependencia.

---

**Próximos pasos recomendados:**

1. Confirmar si hay planes para usar `useI18n.ts`, `launcherHelpers.ts`, o tests E2E
2. Iniciar con Fase 1 (código muerto) para gains rápidos
3. Planificar Fase 2 (stores) con tests exhaustivos
4. Ejecutar Fases 3 y 4 incrementalmente por componente

---

_Fin del informe_
