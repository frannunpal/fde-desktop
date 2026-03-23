import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Notes Dirty State E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      for (const db of databases) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
        }
      }
    });

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('should not show dirty indicator when notepad opens', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const dirtyIndicator = notepadWindow.locator('[title="Unsaved changes"]');
    await expect(dirtyIndicator).not.toBeVisible();
  });

  test('should show dirty indicator after editing content', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await page.keyboard.type('Hello World');
    await page.waitForTimeout(300);

    const dirtyIndicator = notepadWindow.locator('[title="Unsaved changes"]').first();
    await expect(dirtyIndicator).toBeVisible();
  });

  test('should have Save disabled when content is clean', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const fileMenu = notepadWindow.locator('[role="menubar"] >> text=/file/i').first();
    await fileMenu.click();
    await page.waitForTimeout(200);

    const saveItem = page.locator('[role="menuitem"]:has-text("Save"):not(:has-text("Save As"))');
    await expect(saveItem).toBeDisabled();
  });

  test('should have Save enabled when content is dirty', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await page.keyboard.type('New content');
    await page.waitForTimeout(300);

    const fileMenu = notepadWindow.locator('[role="menubar"] >> text=/file/i').first();
    await fileMenu.click();
    await page.waitForTimeout(200);

    const saveItem = page.locator('[role="menuitem"]:has-text("Save"):not(:has-text("Save As"))');
    await expect(saveItem).toBeEnabled();

    await page.keyboard.press('Escape');
  });

  test('should hide dirty indicator after creating new file', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await page.keyboard.type('Some content');
    await page.waitForTimeout(300);

    const dirtyIndicator = notepadWindow.locator('[title="Unsaved changes"]').first();
    await expect(dirtyIndicator).toBeVisible();

    const fileMenu = notepadWindow.locator('[role="menubar"] >> text=/file/i').first();
    await fileMenu.click();
    await page.waitForTimeout(200);

    const newItem = page.locator('[role="menuitem"]:has-text("New")');
    await newItem.click();
    await page.waitForTimeout(300);

    const allDirtyIndicators = notepadWindow.locator('[title="Unsaved changes"]');
    await expect(allDirtyIndicators).toHaveCount(0);
  });

  test('should show dirty indicator in menu bar when content is dirty', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await page.keyboard.type('Modified content');
    await page.waitForTimeout(300);

    const menuBar = notepadWindow.locator('[role="menubar"]');
    const menubarDirtyIndicator = menuBar.locator('[title="Unsaved changes"]');
    await expect(menubarDirtyIndicator).toBeVisible();
  });
});
