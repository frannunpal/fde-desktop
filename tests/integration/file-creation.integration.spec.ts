import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';
import { clearBrowserCache } from '../helpers/e2e-helpers';

test.describe('File Creation Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('create new file via context menu', async ({ page }) => {
    const desktop = page.locator('body');

    await desktop.click({ button: 'right', position: { x: 100, y: 100 } });
    await page.waitForTimeout(300);

    const contextMenu = page.locator('[role="menu"]').first();
    await expect(contextMenu).toBeVisible({ timeout: 3000 });

    const newFileOption = page.getByRole('menuitem', { name: /new.*file|create.*file/i }).first();
    await expect(newFileOption).toBeVisible({ timeout: 3000 });
    await newFileOption.click();

    const createWindow = page
      .locator('[data-testid="window-createItem"], [data-testid*="createItem"]')
      .first();
    await expect(createWindow).toBeVisible({ timeout: 5000 });
  });

  test('create new folder via context menu', async ({ page }) => {
    const desktop = page.locator('body');

    await desktop.click({ button: 'right', position: { x: 200, y: 200 } });
    await page.waitForTimeout(300);

    const contextMenu = page.locator('[role="menu"]').first();
    await expect(contextMenu).toBeVisible({ timeout: 3000 });

    const newFolderOption = page
      .getByRole('menuitem', { name: /new.*folder|create.*folder/i })
      .first();
    await expect(newFolderOption).toBeVisible({ timeout: 3000 });
    await newFolderOption.click();

    const createWindow = page
      .locator('[data-testid="window-createItem"], [data-testid*="createItem"]')
      .first();
    await expect(createWindow).toBeVisible({ timeout: 5000 });
  });
});
