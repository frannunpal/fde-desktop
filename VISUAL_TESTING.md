# 📸 Visual Testing Implementation

## ✅ IMPLEMENTATION COMPLETED

### 📁 Files Created

| File                                                 | Description                                     |
| ---------------------------------------------------- | ----------------------------------------------- |
| `playwright.config.ts`                               | Playwright configuration (Chromium only, local) |
| `tests/visual/desktop/desktop-layout.visual.spec.ts` | Desktop visual tests                            |
| `tests/visual/desktop/file-opening.visual.spec.ts`   | File opening visual tests                       |
| `tests/visual/apps/notepad.visual.spec.ts`           | Notepad visual tests                            |
| `tests/visual/apps/image-viewer.visual.spec.ts`      | ImageViewer visual tests                        |
| `tests/visual/README.md`                             | Complete documentation                          |
| `.gitignore`                                         | Updated to ignore reports but keep snapshots    |

### 📦 Dependencies Installed

```json
{
  "devDependencies": {
    "@playwright/test": "^1.58.2"
  }
}
```

### 🚀 Available Scripts

```bash
# Run visual tests
bun run test:visual

# Update snapshots when UI changes
bun run test:visual:update

# Interactive mode (UI)
bun run test:visual:ui

# Debug tests
bun run test:visual:debug

# See HTML report
bun run test:visual:report
```

### ⚙️ Configuration

- **Browser**: Chromium only (Desktop Chrome)
- **Viewport**: 1280x720
- **Tolerance**: 100px max, 2% ratio
- **Animations**: Disabled
- **Cursor**: Hidden
- **Local only**: Does NOT run in CI/GitHub Actions

### 📊 Tests Created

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

## 🎯 NEXT STEPS

### 1. Install Chromium (if not installed)

```bash
npx playwright install chromium
```

### 2. Run tests for the first time

```bash
bun run test:visual
```

This will create **baseline snapshots** in:

```
tests/visual/desktop/desktop-layout.visual.spec.ts-snapshots/
tests/visual/desktop/file-opening.visual.spec.ts-snapshots/
tests/visual/apps/notepad.visual.spec.ts-snapshots/
tests/visual/apps/image-viewer.visual.spec.ts-snapshots/
```

### 3. Commit snapshots

Snapshots should be committed to git:

```bash
git add tests-visual-snapshots/
git commit -m "chore: add visual testing baselines"
```

---

## 📚 Daily Usage

### During normal development

Visual tests do NOT run automatically with `bun test`. You must run them manually:

```bash
bun run test:visual
```

### Before each commit

Recommended to run `bun run test:visual` to detect regressions.

### If there are intentional UI changes

```bash
bun run test:visual:update
git add tests-visual-snapshots/
git commit -m "chore: update visual baselines for [feature]"
```

### If a test fails

1. See HTML report:

   ```bash
   bun run test:visual:report
   ```

2. View side-by-side differences in the report

3. Decide:
   - **It's a bug**: Fix the code
   - **It's intentional**: Update the snapshot

---

## 🐛 Troubleshooting

### Error: "Browser not installed"

```bash
npx playwright install chromium
```

### Error: "Expected page.goto to be called"

The development server must be running. Playwright starts it automatically, but you can use an existing one:

```bash
# Terminal 1: Start server
bun run dev

# Terminal 2: Run tests
bun run test:visual
```

### Tests fail due to minimal differences

Adjust tolerance in `playwright.config.ts`:

```typescript
expect: {
  toHaveScreenshot: {
    maxDiffPixels: 200,    // Increase from 100 to 200
    maxDiffPixelRatio: 0.05, // Increase from 0.02 to 0.05
  },
},
```

### Tests work locally but fail in CI

Tests are NOT configured to run in CI. If you need CI in the future:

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
         - run: bun ci
         - run: npx playwright install --with-deps chromium
         - run: bun run test:visual
   ```

---

## ✅ FINAL CHECKLIST

- [x] Install `@playwright/test`
- [x] Create `playwright.config.ts`
- [x] Create visual tests (11 tests)
- [x] Update `package.json` with scripts
- [x] Update `.gitignore`
- [x] Exclude Playwright tests from Vitest
- [x] Create visual testing README
- [x] Verify unit tests still pass (765/765)

### Pending (manual):

- [ ] Install Chromium: `npx playwright install chromium`
- [ ] Run first time: `bun run test:visual`
- [ ] Commit initial snapshots

---
