import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Notepad Visual', () => {
  test.beforeEach(async ({ page }) => {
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

    await expect(notepadWindow).toHaveScreenshot('notepad-empty.png');
  });

  test('notepad with content loaded from file', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label*=".md"]').first();

    if ((await mdIcon.count()) === 0) {
      test.skip();
      return;
    }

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
});
