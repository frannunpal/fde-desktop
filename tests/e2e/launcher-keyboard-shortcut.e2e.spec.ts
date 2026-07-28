import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow, openLauncher } from '@/Shared/Testing/Utils';

test.describe('Launcher Ctrl+Space Keyboard Shortcut', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
  });

  test('Ctrl+Space opens the launcher panel', async ({ page }) => {
    // Launcher should be closed initially
    const launcherPanel = page.getByRole('menu', { name: /app launcher/i });
    await expect(launcherPanel).not.toBeVisible();

    // Press Ctrl+Space
    await page.keyboard.press('Control+ ');

    // Launcher panel should appear
    await expect(launcherPanel).toBeVisible({ timeout: 3000 });
  });

  test('Ctrl+Space closes the launcher panel when already open', async ({ page }) => {
    // Open launcher first
    await openLauncher(page);
    const launcherPanel = page.getByRole('menu', { name: /app launcher/i });
    await expect(launcherPanel).toBeVisible();

    // Press Ctrl+Space to close
    await page.keyboard.press('Control+ ');

    // Launcher panel should close
    await expect(launcherPanel).not.toBeVisible({ timeout: 3000 });
  });

  test('Ctrl+Space toggles launcher open/close repeatedly', async ({ page }) => {
    const launcherPanel = page.getByRole('menu', { name: /app launcher/i });

    // First toggle: open
    await page.keyboard.press('Control+ ');
    await expect(launcherPanel).toBeVisible({ timeout: 3000 });

    // Second toggle: close
    await page.keyboard.press('Control+ ');
    await expect(launcherPanel).not.toBeVisible({ timeout: 3000 });

    // Third toggle: open again
    await page.keyboard.press('Control+ ');
    await expect(launcherPanel).toBeVisible({ timeout: 3000 });
  });

  test('Ctrl+Space clears search query when closing', async ({ page }) => {
    // Open launcher
    await openLauncher(page);
    const searchInput = page.getByPlaceholder(/search/i);

    // Type a search query
    await searchInput.fill('notepad');
    await expect(searchInput).toHaveValue('notepad');

    // Close via Ctrl+Space
    await page.keyboard.press('Control+ ');

    // Reopen via Ctrl+Space
    await page.keyboard.press('Control+ ');
    await expect(page.getByRole('menu', { name: /app launcher/i })).toBeVisible({ timeout: 3000 });

    // Search should be cleared
    await expect(searchInput).toHaveValue('');
  });
});
