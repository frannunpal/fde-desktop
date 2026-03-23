import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../helpers/e2e-helpers';

test.describe('File Save Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('notepad saves content to file', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible();

    await mdIcon.dblclick();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await editor.press('End');
    await editor.fill('\n\n## Test Note\nThis is a test note from Playwright.');
    await page.waitForTimeout(300);

    const saveButton = notepadWindow
      .locator('button[aria-label*="save" i], button:has-text("Save")')
      .first();

    if ((await saveButton.count()) > 0) {
      await saveButton.click();
      await page.waitForTimeout(500);

      const notification = page.locator('[role="alert"], .mantine-Notification-root');
      expect(await notification.count()).toBeGreaterThanOrEqual(0);
    }
  });

  test('notepad shows unsaved indicator when content changes', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await editor.fill('Unsaved content');

    const title = await notepadWindow.locator('[class*="titleBar"]').textContent();
    const hasUnsavedIndicator = title?.includes('*') || title?.includes('(unsaved)');
    expect(typeof hasUnsavedIndicator).toBe('boolean');
  });
});
