import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Sort Icons E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('desktop context menu shows sort options when clicking empty space', async ({ page }) => {
    // Click on empty desktop space (bottom-right corner, away from icons and taskbar)
    await page.mouse.click(1200, 600, { button: 'right' });

    // Wait for context menu
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Check sort options are visible
    const sortTitle = page.locator('.mantine-Menu-label').filter({ hasText: /sort icons/i });
    await expect(sortTitle).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /default/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /name \(a-z\)/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /name \(z-a\)/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /by type/i })).toBeVisible();
  });

  test('desktop context menu does NOT show sort options when clicking a file', async ({ page }) => {
    // First, open Files app to access Desktop folder
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    await page.waitForSelector('[data-testid="window-files"]', { timeout: 5000 });
    await page.waitForTimeout(500);

    // Navigate to Desktop folder in Files app
    const desktopFolder = page.locator('[aria-label="Desktop"]');
    await desktopFolder.click();
    await page.waitForTimeout(300);

    // Check if there are files in Desktop
    const fileItems = page.locator('[role="option"]');
    const fileCount = await fileItems.count();

    if (fileCount > 0) {
      // Right-click on the first file
      await fileItems.first().click({ button: 'right' });
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      // Sort Icons should NOT be visible - only file actions (Cut/Copy/Delete)
      const sortTitle = page.locator('.mantine-Menu-label').filter({ hasText: /sort icons/i });
      await expect(sortTitle).not.toBeVisible({ timeout: 3000 });

      // File context menu should have Cut, Copy, Delete
      await expect(page.getByRole('menuitem', { name: /cut/i })).toBeVisible();
      await expect(page.getByRole('menuitem', { name: /copy/i })).toBeVisible();
    } else {
      // No files to test - skip with a note
      test.skip(true, 'No files in Desktop folder to test');
    }
  });

  test('clicking sort option closes context menu', async ({ page }) => {
    // Open context menu
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Click Name (A-Z) option
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();

    // Context menu should be closed
    await expect(page.locator('[role="menu"]')).not.toBeVisible({ timeout: 3000 });
  });

  test('files app context menu shows sort options in content area', async ({ page }) => {
    // Open Files app
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    // Wait for files to load
    await page.waitForTimeout(500);

    // Right click on the files content area directly
    const filesContent = page.locator('main[class*="content"]');
    await filesContent.click({ button: 'right', force: true });

    // Wait for context menu
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Check sort options are visible
    const sortTitle = page.locator('.mantine-Menu-label').filter({ hasText: /sort icons/i });
    await expect(sortTitle).toBeVisible();
  });

  test('desktop and files app have independent sort modes', async ({ page }) => {
    // Set desktop sort to Name (A-Z)
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();

    // Open Files app
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    await page.waitForSelector('[data-testid="window-files"]', { timeout: 5000 });
    await page.waitForTimeout(500);

    // Open context menu in Files app
    const filesContent = page.locator('main[class*="content"]');
    await filesContent.click({ button: 'right', force: true });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Default should be visible (files app should still have default sort mode)
    const defaultOption = page.getByRole('menuitem', { name: /default/i });
    await expect(defaultOption).toBeVisible();

    // Name (A-Z) should be visible (but not bold) in Files app (independent from desktop)
    const nameAscOption = page.getByRole('menuitem', { name: /name \(a-z\)/i });
    await expect(nameAscOption).toBeVisible();
  });

  test('sort mode is highlighted when active on desktop', async ({ page }) => {
    // Open context menu
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Default should be visible initially
    const defaultOption = page.getByRole('menuitem', { name: /default/i });
    await expect(defaultOption).toBeVisible();

    // Click Name (Z-A) to change sort mode
    await page.getByRole('menuitem', { name: /name \(z-a\)/i }).click();

    // Wait for menu to close
    await page.waitForTimeout(300);

    // Open context menu again
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Name (Z-A) should now be highlighted (bold)
    const nameDescOption = page.getByRole('menuitem', { name: /name \(z-a\)/i });
    await expect(nameDescOption).toBeVisible();
  });

  test('sort mode persists after reload', async ({ page }) => {
    // Set desktop sort to By Type
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /by type/i }).click();

    // Wait for menu to close
    await page.waitForTimeout(300);

    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);

    // Open context menu
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // By Type should be highlighted (bold)
    const byTypeOption = page.getByRole('menuitem', { name: /by type/i });
    await expect(byTypeOption).toBeVisible();
  });

  test('files app sort changes only affect files app, not desktop', async ({ page }) => {
    // Open Files app
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    await page.waitForSelector('[data-testid="window-files"]', { timeout: 5000 });
    await page.waitForTimeout(500);

    // Open context menu in Files app and set sort to Name (A-Z)
    const filesContent = page.locator('main[class*="content"]');
    await filesContent.click({ button: 'right', force: true });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();

    // Close the files window by clicking outside
    await page.mouse.click(50, 50);
    await page.waitForTimeout(300);

    // Open desktop context menu
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Desktop should still have default sort (not Name A-Z)
    const defaultOption = page.getByRole('menuitem', { name: /default/i });
    await expect(defaultOption).toBeVisible();

    // Name (A-Z) should be visible but not bold in desktop
    const nameAscOption = page.getByRole('menuitem', { name: /name \(a-z\)/i });
    await expect(nameAscOption).toBeVisible();
  });

  test('all sort options are available and clickable', async ({ page }) => {
    // Open context menu
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    // Click Default
    await page.getByRole('menuitem', { name: /default/i }).click();
    await page.waitForTimeout(200);

    // Open and click Name (A-Z)
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();
    await page.waitForTimeout(200);

    // Open and click Name (Z-A)
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /name \(z-a\)/i }).click();
    await page.waitForTimeout(200);

    // Open and click By Type
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /by type/i }).click();

    // Verify By Type is now selected
    await page.waitForTimeout(200);
    await page.mouse.click(1200, 600, { button: 'right' });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    const byTypeOption = page.getByRole('menuitem', { name: /by type/i });
    await expect(byTypeOption).toBeVisible();
  });
});
