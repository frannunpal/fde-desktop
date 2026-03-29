import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Notepad Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('empty notepad window', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    await expect(notepadWindow).toHaveScreenshot('notepad-empty.png', {
      maxDiffPixelRatio: 0.1,
      threshold: 0.3,
    });
  });

  test('notepad with content loaded from file', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label*=".md"]').first();

    await mdIcon.dblclick();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(1500);

    await expect(notepadWindow).toHaveScreenshot('notepad-with-content.png');
  });

  test('notepad toolbar buttons', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const toolbar = notepadWindow.locator('nav, [role="toolbar"]').first();
    if ((await toolbar.count()) > 0) {
      await expect(toolbar).toHaveScreenshot('notepad-toolbar.png');
    }
  });

  test('notepad menubar when clean', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const menuBar = notepadWindow.locator('[role="menubar"]').first();
    await expect(menuBar).toBeVisible({ timeout: 5000 });

    await expect(menuBar).toHaveScreenshot('notepad-menubar-clean.png');
  });

  test('notepad menubar with dirty indicator', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await page.keyboard.type('Modified content');
    await page.waitForTimeout(300);

    const menuBar = notepadWindow.locator('[role="menubar"]').first();
    await expect(menuBar).toHaveScreenshot('notepad-menubar-dirty.png');
  });
});
