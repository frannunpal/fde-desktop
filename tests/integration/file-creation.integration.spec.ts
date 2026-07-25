import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { clearBrowserCache, ensureTestUser, waitForFileSystem } from '../helpers/e2e-helpers';
import { openContextMenuOnDesktop } from '../helpers/docker-helpers';

test.describe('File Creation Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Ensure a test user exists so the desktop loads (login screen bypassed)
    await ensureTestUser(page);

    await waitForFileSystem(page);

    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('create new file via context menu', async ({ page }) => {
    await openContextMenuOnDesktop(page);

    const newFileOption = page.getByRole('menuitem', { name: /new.*file|create.*file/i }).first();
    await expect(newFileOption).toBeVisible({ timeout: 5000 });
    await newFileOption.click();

    const createWindow = page
      .locator('[data-testid="window-createItem"], [data-testid*="createItem"]')
      .first();
    await expect(createWindow).toBeVisible({ timeout: 5000 });
  });

  test('create new folder via context menu', async ({ page }) => {
    await openContextMenuOnDesktop(page);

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
