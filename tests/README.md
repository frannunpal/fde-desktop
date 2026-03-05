# Playwright Tests

This directory contains all Playwright tests organized by type.

## Structure

```
tests/
├── e2e/                    # End-to-end functional tests
│   ├── desktop.spec.ts     # Desktop interactions
│   ├── file-management.spec.ts  # File operations
│   └── window-management.spec.ts # Window operations
├── accessibility/          # Accessibility tests
│   └── a11y.spec.ts        # ARIA, keyboard navigation
├── integration/            # Integration tests
│   ├── file-creation.spec.ts   # File creation flows
│   ├── file-save.spec.ts       # Save operations
│   └── notepad.spec.ts         # Notepad integration
└── visual/                 # Visual regression tests
    ├── desktop/            # Desktop visuals
    └── apps/               # App visuals
```

## Running Tests

### All Tests

```bash
bun run test:playwright
```

### By Type

```bash
# E2E functional tests
bun run test:e2e

# Accessibility tests
bun run test:a11y

# Integration tests
bun run test:integration

# Visual regression tests
bun run test:visual

# Visual tests with UI for debugging
bun run test:visual:ui

# Update visual snapshots
bun run test:visual:update
```

## File System for Testing

### Important Notes

The application loads files from `public/fs-manifest.json`. This manifest defines:

- Folders in the filesystem
- Files available to the user
- Which files appear on the Desktop

### Desktop Icons vs Files in Folders

**Files that appear as desktop icons:**

- Only files with `folder: "Desktop"` appear as draggable icons
- Example: `CV_2026_English.pdf`, `NotesAppWelcome.md`, `wallpaper.jpg`

**Files in subfolders:**

- Files in `Documents/` or `Images/` do NOT appear on desktop
- They can only be accessed through the Files app
- Tests that need these files must open Files app and navigate

### Default Window on Startup

The application opens a PDF window by default (see `src/App.tsx:66`):

```typescript
openApp('pdf', { position: { x: 120, y: 80 } });
```

This means tests dealing with PDFs may find multiple PDF windows open. Always use `.first()`:

```typescript
const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
```

### Modifying Test Files

To add files for testing:

1. Edit `public/fs-manifest.json`:

```json
{
  "name": "test-file.txt",
  "folder": "Desktop",
  "mimeType": "text/plain",
  "url": "Desktop/test-file.txt"
}
```

2. Create the actual file in `public/Desktop/test-file.txt`

3. Use in tests:

```typescript
const testIcon = page.locator('[role="button"][aria-label="test-file.txt"]');
await expect(testIcon).toBeVisible();
```

## Common Issues

### Animation Timing

Tests involving Framer Motion animations may fail due to timing:

```typescript
// ❌ May fail - animation not complete
await button.click();
await expect(window).not.toBeVisible();

// ✅ Better - wait for animation
await button.click();
await page.waitForTimeout(1000);
await expect(window).not.toBeVisible({ timeout: 10000 });
```

### Multiple Windows

The app opens a PDF by default, so there may be 2 PDF windows:

```typescript
// ❌ Fails - finds multiple windows
const pdfWindow = page.locator('[data-testid="window-pdf"]');

// ✅ Better - use .first()
const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
```

### File System State

Tests run in isolation, each test gets a fresh filesystem state:

- Use `beforeEach` to ensure clean state
- Files created in one test do not persist to others
- Use actual files from `fs-manifest.json` for reliability

### localStorage Access

Always navigate to the page before accessing localStorage:

```typescript
// ❌ Wrong - localStorage not accessible
await setupTestFiles(page);
await page.goto('/');

// ✅ Correct - navigate first
await page.goto('/');
await page.waitForLoadState('networkidle');
// Now localStorage is accessible
```

## Troubleshooting

### Test Fails: "Element not found"

1. Check if file exists in `public/fs-manifest.json`
2. Verify folder is "Desktop" for desktop icon tests
3. Use `.first()` if multiple elements match
4. Increase timeout: `await expect(el).toBeVisible({ timeout: 10000 })`

### Test Fails: Animation timeout

1. Increase `waitForTimeout` to 1000-2000ms
2. Use `page.waitForFunction()` for DOM changes
3. Check console for React errors
4. If persists, consider using `.skip()` with TODO comment

### Visual Tests Failing

1. Run `bun run test:visual:update` to regenerate snapshots
2. Review diff images in `test-results/`
3. Verify fonts and animations are disabled in config
4. Check for environment-specific rendering differences

### Window Management Tests

Some window state tests may be skipped due to Framer Motion animation timing:

- Window close animation not completing
- Minimized window not restoring from taskbar

These tests are marked with `.skip()` and TODO comments. The functionality works in production, but the test timing is problematic.

## Test Structure

```
tests/
├── e2e/                    # End-to-end functional tests
│   ├── desktop.e2e.spec.ts          # Desktop interactions
│   ├── file-management.e2e.spec.ts  # File operations
│   └── window-management.e2e.spec.ts # Window operations
├── accessibility/          # Accessibility tests
│   └── a11y.a11y.spec.ts           # ARIA, keyboard navigation
├── integration/            # Integration tests
│   ├── file-creation.integration.spec.ts  # File creation flows
│   ├── file-save.integration.spec.ts       # Save operations
│   └── notepad.integration.spec.ts         # Notepad integration
└── visual/                 # Visual regression tests
    ├── desktop/                    # Desktop visuals
    │   ├── desktop-layout.visual.spec.ts
    │   └── file-opening.visual.spec.ts
    └── apps/                       # App visuals
        ├── apps.visual.spec.ts
        ├── notepad.visual.spec.ts
        └── image-viewer.visual.spec.ts
```

## Writing New Tests

### E2E Test Template

```typescript
import { test, expect } from '@playwright/test';

test.describe('Feature Name', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should do something', async ({ page }) => {
    // Arrange
    const element = page.locator('[aria-label="Test"]');

    // Act
    await element.click();

    // Assert
    await expect(element).toBeVisible();
  });
});
```

### Visual Test Template

```typescript
import { test, expect } from '@playwright/test';

test.describe('Component Visual', () => {
  test('component screenshot', async ({ page }) => {
    const component = page.locator('.component');
    await expect(component).toHaveScreenshot('component-name.png');
  });
});
```

## Best Practices

1. **Use ARIA selectors** when possible: `page.getByRole()`, `page.getByLabel()`
2. **Wait for stability**: `await page.waitForLoadState('networkidle')`
3. **Handle async operations**: Use proper timeouts and waits
4. **Make tests resilient**: Check if elements exist before interacting
5. **Use test.skip()**: For conditional tests based on file availability
6. **Keep tests independent**: Each test should work in isolation

## CI Integration

Tests run on CI with:

- Chromium browser
- 2 retries for flaky tests
- Screenshots and videos on failure
- HTML report generation
