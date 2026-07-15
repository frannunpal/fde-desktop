import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('FilesApp Toolbar — New Folder / New File Buttons', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('New Folder button is visible in FilesApp toolbar', async ({ page }) => {
    // Open FilesApp from desktop
    const filesIcon = page.locator('[role="button"][aria-label*="Files" i]').first();
    await filesIcon.dblclick();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 10000 });

    // New Folder button should be in the toolbar
    const newFolderBtn = filesWindow.getByRole('button', { name: /new folder/i });
    await expect(newFolderBtn).toBeVisible({ timeout: 5000 });
  });

  test('New File button is visible in FilesApp toolbar', async ({ page }) => {
    const filesIcon = page.locator('[role="button"][aria-label*="Files" i]').first();
    await filesIcon.dblclick();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 10000 });

    const newFileBtn = filesWindow.getByRole('button', { name: /new file/i });
    await expect(newFileBtn).toBeVisible({ timeout: 5000 });
  });

  test('New Folder button opens create folder dialog', async ({ page }) => {
    const filesIcon = page.locator('[role="button"][aria-label*="Files" i]').first();
    await filesIcon.dblclick();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 10000 });

    // Click New Folder
    const newFolderBtn = filesWindow.getByRole('button', { name: /new folder/i });
    await newFolderBtn.click();

    // A create item window should appear
    const createWindow = page.locator('[data-testid*="create"]').first();
    await expect(createWindow).toBeVisible({ timeout: 5000 });
  });

  test('New File button opens create file dialog', async ({ page }) => {
    const filesIcon = page.locator('[role="button"][aria-label*="Files" i]').first();
    await filesIcon.dblclick();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 10000 });

    // Click New File
    const newFileBtn = filesWindow.getByRole('button', { name: /new file/i });
    await newFileBtn.click();

    // A create item window should appear
    const createWindow = page.locator('[data-testid*="create"]').first();
    await expect(createWindow).toBeVisible({ timeout: 5000 });
  });
});

test.describe('FilesApp — Empty State', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('shows empty state message when folder has no content', async ({ page }) => {
    // Open FilesApp
    const filesIcon = page.locator('[role="button"][aria-label*="Files" i]').first();
    await filesIcon.dblclick();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 10000 });

    // Navigate to an empty folder (Documents should be empty in test data)
    const documentsFolder = filesWindow.getByRole('option', { name: /open folder documents/i });
    if (await documentsFolder.isVisible()) {
      await documentsFolder.dblclick();
      await page.waitForTimeout(500);

      // Should show the empty state message
      await expect(page.getByText(/you must add content/i)).toBeVisible({ timeout: 5000 });
    }
  });
});
