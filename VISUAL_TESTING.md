# 📸 Visual Testing Implementation

## ✅ IMPLEMENTACIÓN COMPLETADA

### 📁 Archivos Creados

| Archivo                                              | Descripción                                              |
| ---------------------------------------------------- | -------------------------------------------------------- |
| `playwright.config.ts`                               | Configuración de Playwright (solo Chromium, local)       |
| `tests/visual/desktop/desktop-layout.visual.spec.ts` | Tests visuales del Desktop                               |
| `tests/visual/desktop/file-opening.visual.spec.ts`   | Tests visuales de apertura de archivos                   |
| `tests/visual/apps/notepad.visual.spec.ts`           | Tests visuales de Notepad                                |
| `tests/visual/apps/image-viewer.visual.spec.ts`      | Tests visuales de ImageViewer                            |
| `tests/visual/README.md`                             | Documentación completa                                   |
| `.gitignore`                                         | Actualizado para ignorar reportes pero guardar snapshots |

### 📦 Dependencias Instaladas

```json
{
  "devDependencies": {
    "@playwright/test": "^1.58.2"
  }
}
```

### 🚀 Scripts Disponibles

```bash
# run visual tests
bun run test:visual

# Update snapshots cuando cambie la UI
bun run test:visual:update

# Interactive mode (UI)
bun run test:visual:ui

# Debug tests
bun run test:visual:debug

# See HTML report
bun run test:visual:report
```

### ⚙️ Configuración

- **Browser**: Solo Chromium (Desktop Chrome)
- **Viewport**: 1280x720
- **Tolerancia**: 100px máximo, 2% ratio
- **Animaciones**: Desactivadas
- **Cursor**: Oculto
- **Solo local**: NO corre en CI/GitHub Actions

### 📊 Tests Creados

#### Desktop Layout (3 tests)

- Desktop baseline con iconos
- Desktop icons visible
- Taskbar visible

#### File Opening (3 tests)

- Opening markdown file shows notepad with content
- Opening image file shows image viewer
- Opening PDF file shows PDF viewer

#### Notepad (3 tests)

- Empty notepad window
- Notepad with content loaded from file
- Notepad toolbar buttons

#### Image Viewer (2 tests)

- Image viewer with image loaded
- Image viewer controls

**Total**: 11 tests visuales

---

## 🎯 PRÓXIMOS PASOS

### 1. Instalar Chromium (si no se instaló)

```bash
npx playwright install chromium
```

### 2. Ejecutar tests por primera vez

```bash
bun run test:visual
```

Esto creará los **baseline snapshots** en:

```
tests/visual/desktop/desktop-layout.visual.spec.ts-snapshots/
tests/visual/desktop/file-opening.visual.spec.ts-snapshots/
tests/visual/apps/notepad.visual.spec.ts-snapshots/
tests/visual/apps/image-viewer.visual.spec.ts-snapshots/
```

### 3. Commit de snapshots

Los snapshots deben ir en git:

```bash
git add tests-visual-snapshots/
git commit -m "chore: add visual testing baselines"
```

---

## 📚 Uso Diario

### Durante desarrollo normal

Los tests visuales NO corren automáticamente con `npm test`. Debes ejecutarlos manualmente:

```bash
bun run test:visual
```

### Antes de cada commit

Recomendado ejecutar `bun run test:visual` para detectar regresiones.

### Si hay cambios intencionales en UI

```bash
bun run test:visual:update
git add tests-visual-snapshots/
git commit -m "chore: update visual baselines for [feature]"
```

### Si un test falla

1. See HTML report:

   ```bash
   bun run test:visual:report
   ```

2. Ver diferencias lado a lado en el reporte

3. Decidir:
   - **Es un bug**: Corregir código
   - **Es un cambio intencional**: Actualizar snapshot

---

## 🐛 Troubleshooting

### Error: "Browser not installed"

```bash
npx playwright install chromium
```

### Error: "Expected page.goto to be called"

El servidor de desarrollo debe estar corriendo. Playwright lo inicia automáticamente, pero puedes usar uno existente:

```bash
# Terminal 1: Iniciar servidor
npm run dev

# Terminal 2: Ejecutar tests
bun run test:visual
```

### Los tests fallan por diferencias mínimas

Ajustar tolerancia en `playwright.config.ts`:

```typescript
expect: {
  toHaveScreenshot: {
    maxDiffPixels: 200,    // Aumentar de 100 a 200
    maxDiffPixelRatio: 0.05, // Aumentar de 0.02 a 0.05
  },
},
```

### Tests funcionan en local pero fallan en CI

Los tests NO están configurados para correr en CI. Si necesitas CI en el futuro:

1. Actualizar `playwright.config.ts`:

   ```typescript
   retries: process.env.CI ? 2 : 0,
   workers: process.env.CI ? 1 : undefined,
   ```

2. Crear workflow de GitHub Actions:
   ```yaml
   # .github/workflows/visual-tests.yml
   name: Visual Tests
   on: [push]
   jobs:
     visual:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - run: npm ci
         - run: npx playwright install --with-deps chromium
         - run: bun run test:visual
   ```

---

## ✅ CHECKLIST FINAL

- [x] Instalar `@playwright/test`
- [x] Crear `playwright.config.ts`
- [x] Crear tests visuales (11 tests)
- [x] Actualizar `package.json` con scripts
- [x] Actualizar `.gitignore`
- [x] Excluir tests de Playwright de Vitest
- [x] Crear README de visual testing
- [x] Verificar que tests unitarios sigan pasando (765/765)

### Pendiente (manual):

- [ ] Instalar Chromium: `npx playwright install chromium`
- [ ] Ejecutar primera vez: `bun run test:visual`
- [ ] Commit de snapshots iniciales

---

**Nota**: Los tests visuales han sido configurados siguiendo las mejores prácticas del `programming_rules.md` secciones 9.13.
