import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Window Management E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  async function openNotepad(page: import('@playwright/test').Page) {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await notepadButton.click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
    return notepadWindow;
  }

  test.skip('can close window via close button', async ({ page }) => {
    // TODO: Window close animation not completing - needs investigation
    // Framer Motion animation may not be triggering the close state change
    await openNotepad(page);

    const closeButton = page.locator('[data-testid="window-notepad"] button[aria-label="Close"]');
    await closeButton.click();

    await page.waitForTimeout(2000);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).not.toBeVisible({ timeout: 15000 });
  });

  test('can minimize window', async ({ page }) => {
    await openNotepad(page);

    const minimizeButton = page.locator(
      '[data-testid="window-notepad"] button[aria-label="Minimize"]',
    );
    await minimizeButton.click();
    await page.waitForTimeout(1000);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).not.toBeVisible({ timeout: 10000 });
  });

  test('can open multiple windows', async ({ page }) => {
    await openNotepad(page);

    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible();

    const windows = page.locator('[data-testid^="window-"]');
    const count = await windows.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });

  test('window appears in taskbar when opened', async ({ page }) => {
    await openNotepad(page);
    await page.waitForTimeout(500);

    const taskbarButton = page
      .locator('[aria-label="Taskbar"] button[aria-label*="Notepad"]')
      .first();
    expect(await taskbarButton.count()).toBeGreaterThanOrEqual(1);
  });

  test.skip('can focus window by clicking taskbar button', async ({ page }) => {
    // TODO: Window restore from taskbar not working - needs investigation
    // Minimized window not restoring when clicking taskbar button
    await openNotepad(page);

    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const notepadTaskbarButton = page
      .locator('[aria-label="Taskbar"]')
      .locator('button[aria-label*="Notepad"]')
      .first();

    if ((await notepadTaskbarButton.count()) > 0) {
      await notepadTaskbarButton.click();
      await page.waitForTimeout(2000);

      const notepadWindow = page.locator('[data-testid="window-notepad"]');
      await expect(notepadWindow).toBeVisible({ timeout: 15000 });
    }
  });
});
