import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Desktop E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('desktop loads with icons', async ({ page }) => {
    const icons = page.locator('[role="button"][aria-label]');
    await expect(icons.first()).toBeVisible();
    const count = await icons.count();
    expect(count).toBeGreaterThan(0);
  });

  test('taskbar is visible', async ({ page }) => {
    const taskbar = page.locator('[aria-label="Taskbar"]');
    await expect(taskbar).toBeVisible();
  });

  test('launcher opens and shows apps', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();

    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await expect(notepadButton).toBeVisible();
  });

  test('can open notepad from launcher', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const notepadButton = page.getByRole('menuitem', { name: /notepad/i });
    await notepadButton.click();

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });
  });

  test('can open files app from launcher', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
  });

  test('icons respect taskbar boundary', async ({ page }) => {
    const taskbar = page.locator('[aria-label="Taskbar"]');
    const taskbarBox = await taskbar.boundingBox();

    if (!taskbarBox) {
      test.skip(true, 'Taskbar not found');
      return;
    }

    const icons = page.locator('[role="button"][aria-label]');
    const count = await icons.count();

    for (let i = 0; i < count; i++) {
      const iconBox = await icons.nth(i).boundingBox();
      if (iconBox) {
        expect(iconBox.y + iconBox.height).toBeLessThan(taskbarBox.y);
      }
    }
  });
});
