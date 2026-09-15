import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { openAppFromLauncher } from '@/Shared/Testing/Utils';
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
      threshold: 0.4,
    });
  });

  test.setTimeout(60000);
  test('notepad with content loaded from file', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label*=".md"]').first();

    // A synthesized double-click never reaches the icon: the desktop icon's drag
    // sensor captures the pointer, so `dblclick` does not fire. Dispatch the event
    // sequence the icon handler listens for instead.
    await mdIcon.evaluate(el => {
      const base = { bubbles: true, cancelable: true, view: window, detail: 1 };
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
        el.dispatchEvent(new MouseEvent(type, base));
      }
      const doubleClick = { ...base, detail: 2 };
      for (const type of ['mousedown', 'mouseup', 'click', 'dblclick']) {
        el.dispatchEvent(new MouseEvent(type, doubleClick));
      }
    });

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
