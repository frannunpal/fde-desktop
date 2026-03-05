# Playwright Visual Testing

This directory contains the application's **visual tests** using Playwright.

## 📋 What are visual tests?

Visual tests capture screenshots of the application and compare them with a "baseline" version (reference). If there are visual differences (regressions), the test fails.

## 🚀 How to use

### Run visual tests

```bash
# Run all visual tests
bun run test:visual

# Run with interactive UI
bun run test:visual:ui

# Debug tests
bun run test:visual:debug

# See HTML report
bun run test:visual:report
```

### Update baselines

When you intentionally change the UI, you need to update the snapshots:

```bash
# Update all snapshots
bun run test:visual:update

# Update only a specific file
npx playwright test tests/visual/desktop/file-opening.visual.spec.ts --update-snapshots
```

## 📁 Estructura

```
tests/visual/
├── desktop/              # Tests del Desktop
│   ├── desktop-layout.visual.spec.ts
│   └── file-opening.visual.spec.ts
└── apps/                 # Tests de aplicaciones
    ├── notepad.visual.spec.ts
    └── image-viewer.visual.spec.ts
```

## 🔧 Configuration

Tests use:

- **Chromium** (Desktop Chrome browser only)
- **Viewport**: 1280x720
- **Tolerance**: 100px max difference, 2% difference

See `playwright.config.ts` for more details.

## 🎨 Development workflow

1. **Normal development**: Visual tests don't run automatically with `bun test`
2. **Before commit**: Run `bun run test:visual` manually
3. **If it fails**: Check the HTML report (`bun run test:visual:report`)
4. **If the change is intentional**: Update snapshots (`bun run test:visual:update`)
5. **Commit snapshots**: Files in `tests-visual-snapshots/` should be committed to git

## ⚠️ Important

- **Baselines in git**: Snapshots must be versioned
- **Local only**: These tests do NOT run in CI/GitHub Actions
- **OS specific**: Screenshots may vary between operating systems
- **Determinism**: We disable animations and hide the cursor

## 🐛 Debugging

If a visual test fails:

1. Check the HTML report:

   ```bash
   bun run test:visual:report
   ```

2. View side-by-side differences in the report

3. If it's intentional, update the snapshot

4. If it's a bug, fix the code and re-run

## 📚 Recursos

- [Playwright Documentation](https://playwright.dev/docs/)
- [Visual Testing Guide](https://playwright.dev/docs/test-snapshots)
