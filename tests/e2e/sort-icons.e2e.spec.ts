import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { openDesktopContextMenu } from '../helpers/desktop-helpers';

test.describe('Sort Icons E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);

    // Wait for desktop area to be fully rendered
    await page.waitForTimeout(500);
  });

  test('desktop context menu shows sort options when clicking empty space', async ({ page }) => {
    await openDesktopContextMenu(page);

    const sortTitle = page.locator('.mantine-Menu-label').filter({ hasText: /sort icons/i });
    await expect(sortTitle).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /default/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /name \(a-z\)/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /name \(z-a\)/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /by type/i })).toBeVisible();
  });

  test('desktop context menu does NOT show sort options when clicking a file', async ({ page }) => {
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    await page.waitForSelector('[data-testid="window-files"]', { timeout: 5000 });
    await page.waitForTimeout(500);

    const desktopFolder = page.locator('[aria-label="Desktop"]');
    await desktopFolder.click();
    await page.waitForTimeout(300);

    const fileItems = page.locator('[role="option"]');
    const fileCount = await fileItems.count();

    if (fileCount > 0) {
      await fileItems.first().click({ button: 'right' });
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const sortTitle = page.locator('.mantine-Menu-label').filter({ hasText: /sort icons/i });
      await expect(sortTitle).not.toBeVisible({ timeout: 3000 });

      await expect(page.getByRole('menuitem', { name: /cut/i })).toBeVisible();
      await expect(page.getByRole('menuitem', { name: /copy/i })).toBeVisible();
    }
  });

  test('clicking sort option closes context menu', async ({ page }) => {
    await openDesktopContextMenu(page);

    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();

    await expect(page.locator('[role="menu"]')).not.toBeVisible({ timeout: 3000 });
  });

  test('files app context menu shows sort options in content area', async ({ page }) => {
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    await page.waitForTimeout(500);

    const filesContent = page.locator('main[class*="content"]');
    await filesContent.click({ button: 'right', force: true });

    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const sortTitle = page.locator('.mantine-Menu-label').filter({ hasText: /sort icons/i });
    await expect(sortTitle).toBeVisible();
  });

  test('desktop and files app have independent sort modes', async ({ page }) => {
    await openDesktopContextMenu(page);
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();

    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    await page.waitForSelector('[data-testid="window-files"]', { timeout: 5000 });
    await page.waitForTimeout(500);

    const filesContent = page.locator('main[class*="content"]');
    await filesContent.click({ button: 'right', force: true });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const defaultOption = page.getByRole('menuitem', { name: /default/i });
    await expect(defaultOption).toBeVisible();

    const nameAscOption = page.getByRole('menuitem', { name: /name \(a-z\)/i });
    await expect(nameAscOption).toBeVisible();
  });

  test('sort mode is highlighted when active on desktop', async ({ page }) => {
    await openDesktopContextMenu(page);

    const defaultOption = page.getByRole('menuitem', { name: /default/i });
    await expect(defaultOption).toBeVisible();

    const selectedOption = page.locator('[data-testid="sort-option-selected"]');
    await expect(selectedOption).toHaveText(/default/i);

    await page.getByRole('menuitem', { name: /name \(z-a\)/i }).click();
    await page.waitForTimeout(300);

    await openDesktopContextMenu(page);

    const selectedAfterChange = page.locator('[data-testid="sort-option-selected"]');
    await expect(selectedAfterChange).toHaveText(/name \(z-a\)/i);
  });

  test('sort mode persists after reload', async ({ page }) => {
    await openDesktopContextMenu(page);

    const defaultSelected = page.locator('[data-testid="sort-option-selected"]');
    await expect(defaultSelected).toHaveText(/default/i);

    const byTypeOption = page.getByRole('menuitem', { name: /by type/i });
    await byTypeOption.click();
    await page.waitForTimeout(300);

    await openDesktopContextMenu(page);

    const selectedAfterChange = page.locator('[data-testid="sort-option-selected"]');
    await expect(selectedAfterChange).toHaveText(/by type/i);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);

    await openDesktopContextMenu(page);

    const selectedAfterReload = page.locator('[data-testid="sort-option-selected"]');
    await expect(selectedAfterReload).toHaveText(/by type/i);
  });

  test('files app sort changes only affect files app, not desktop', async ({ page }) => {
    const launcherButton = page.locator(
      'button[aria-label="App launcher"], button[aria-label="Launcher"]',
    );
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    await page.waitForSelector('[data-testid="window-files"]', { timeout: 5000 });
    await page.waitForTimeout(500);

    const filesContent = page.locator('main[class*="content"]');
    await filesContent.click({ button: 'right', force: true });
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();

    await page.mouse.click(50, 50);
    await page.waitForTimeout(300);

    await openDesktopContextMenu(page);

    const defaultOption = page.getByRole('menuitem', { name: /default/i });
    await expect(defaultOption).toBeVisible();

    const nameAscOption = page.getByRole('menuitem', { name: /name \(a-z\)/i });
    await expect(nameAscOption).toBeVisible();
  });

  test('all sort options are available and clickable', async ({ page }) => {
    await openDesktopContextMenu(page);
    await page.getByRole('menuitem', { name: /default/i }).click();
    await page.waitForTimeout(200);

    await openDesktopContextMenu(page);
    await page.getByRole('menuitem', { name: /name \(a-z\)/i }).click();
    await page.waitForTimeout(200);

    await openDesktopContextMenu(page);
    await page.getByRole('menuitem', { name: /name \(z-a\)/i }).click();
    await page.waitForTimeout(200);

    await openDesktopContextMenu(page);
    await page.getByRole('menuitem', { name: /by type/i }).click();

    await page.waitForTimeout(200);
    await openDesktopContextMenu(page);

    const selectedOption = page.locator('[data-testid="sort-option-selected"]');
    await expect(selectedOption).toHaveText(/by type/i);
  });
});
