import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Window Management E2E Tests', () => {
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

  async function openFilesApp(page: import('@playwright/test').Page) {
    await openAppFromLauncher(page, 'files');

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
    return filesWindow;
  }

  async function openNotepadApp(page: import('@playwright/test').Page) {
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
    return notepadWindow;
  }

  test('can close window via close button', async ({ page }) => {
    await openFilesApp(page);

    const closeButton = page.locator('[data-testid="window-files"] button[aria-label="Close"]');
    await closeButton.click();

    await page.waitForTimeout(2000);

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).not.toBeVisible({ timeout: 15000 });
  });

  test('can minimize window', async ({ page }) => {
    await openNotepadApp(page);

    const minimizeButton = page.locator(
      '[data-testid="window-notepad"] button[aria-label="Minimize"]',
    );
    await minimizeButton.click();
    await page.waitForTimeout(1000);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).not.toBeVisible({ timeout: 10000 });
  });

  test('can open multiple windows', async ({ page }) => {
    await openNotepadApp(page);

    await openAppFromLauncher(page, 'files');

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible();

    const windows = page.locator('[data-testid^="window-"]');
    const count = await windows.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });

  test('window appears in taskbar when opened', async ({ page }) => {
    await openNotepadApp(page);
    await page.waitForTimeout(500);

    const taskbarButton = page
      .locator('[aria-label="Taskbar"] button[aria-label*="Notepad"]')
      .first();
    expect(await taskbarButton.count()).toBeGreaterThanOrEqual(1);
  });

  test('can focus window by clicking taskbar button (does NOT minimize)', async ({ page }) => {
    await openAppFromLauncher(page, 'files');
    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Files is behind Notepad — click its taskbar button
    const filesTaskbarButton = page
      .locator('[aria-label="Taskbar"]')
      .locator('button[aria-label*="Files"]')
      .first();

    await expect(filesTaskbarButton).toBeVisible({ timeout: 3000 });
    await filesTaskbarButton.click();
    await page.waitForTimeout(1000);

    // Files should still be visible (NOT minimized)
    const filesWindowAfterClick = page.locator('[data-testid="window-files"]');
    await expect(filesWindowAfterClick).toBeVisible({ timeout: 5000 });
  });

  test('clicking taskbar button on focused window minimizes it', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Click taskbar button for Notepad (it's focused)
    const notepadTaskbarButton = page
      .locator('[aria-label="Taskbar"]')
      .locator('button[aria-label*="Notepad"]')
      .first();

    await expect(notepadTaskbarButton).toBeVisible({ timeout: 3000 });
    await notepadTaskbarButton.click();
    await page.waitForTimeout(1000);

    // Notepad should be minimized (not visible)
    await expect(notepadWindow).not.toBeVisible({ timeout: 10000 });
  });

  test('clicking taskbar button on minimized window restores it', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Minimize via taskbar
    const notepadTaskbarButton = page
      .locator('[aria-label="Taskbar"]')
      .locator('button[aria-label*="Notepad"]')
      .first();
    await notepadTaskbarButton.click();
    await page.waitForTimeout(1000);
    await expect(notepadWindow).not.toBeVisible({ timeout: 10000 });

    // Click taskbar button again to restore
    await notepadTaskbarButton.click();
    await page.waitForTimeout(1000);

    // Notepad should be visible again
    await expect(notepadWindow).toBeVisible({ timeout: 10000 });
  });

  test('When closing an app with dirty state, it shows confirmation modal', async ({ page }) => {
    await openNotepadApp(page);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await expect(editor).toBeVisible({ timeout: 5000 });

    await editor.click();
    await page.keyboard.type('Unsaved content');
    await page.waitForTimeout(300);

    const closeButton = notepadWindow.locator('button[aria-label="Close"]');
    await closeButton.click();

    const unsavedModal = page
      .locator('[role="dialog"]')
      .locator('text=/unsaved|save.*changes|discard/i')
      .first();
    await expect(unsavedModal).toBeVisible({ timeout: 5000 });
  });
});
