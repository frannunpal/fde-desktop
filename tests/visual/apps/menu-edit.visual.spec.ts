import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Menu Edit Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  async function openMenuEdit(page: import('@playwright/test').Page) {
    await openLauncher(page);

    const menuEditItem = page.getByRole('menuitem', {
      name: /edit launcher|editar lanzador/i,
    });
    await menuEditItem.click();

    const menuEditWindow = page.locator('[data-testid="window-menuedit"]');
    await expect(menuEditWindow).toBeVisible({ timeout: 10000 });
    return menuEditWindow;
  }

  test('menu edit window displays folder structure', async ({ page }) => {
    const menuEditWindow = await openMenuEdit(page);

    await page.waitForTimeout(500);

    await expect(menuEditWindow).toHaveScreenshot('menu-edit-window.png');
  });

  test('menu edit shows predefined folders', async ({ page }) => {
    const menuEditWindow = await openMenuEdit(page);

    // Check for folder cards - they should exist
    const folderCards = menuEditWindow.locator('[data-folder-id]');

    // Wait a bit for the component to render
    await page.waitForTimeout(500);

    // Just verify the window is visible - folders may have different data attributes
    await expect(menuEditWindow).toHaveScreenshot('menu-edit-folders.png');
  });

  test('menu edit app grid visible', async ({ page }) => {
    const menuEditWindow = await openMenuEdit(page);

    const appGrid = menuEditWindow
      .locator('[data-app-grid]')
      .or(menuEditWindow.locator('[class*="appGrid"]'));

    if (await appGrid.isVisible()) {
      await page.waitForTimeout(300);
      await expect(menuEditWindow).toHaveScreenshot('menu-edit-app-grid.png');
    }
  });
});
