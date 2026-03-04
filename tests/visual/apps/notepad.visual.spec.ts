import { test, expect } from '@playwright/test';

test.describe('Notepad Visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('empty notepad window', async ({ page }) => {
    // Open notepad from launcher
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();

    // Wait for launcher panel to be visible
    await page.waitForSelector(
      '[aria-label="Launcher"] + *, [role="dialog"], .mantine-Popover-dropdown',
      { timeout: 5000 },
    );

    // Click on notepad - find by text or icon
    const notepadButton = page.getByRole('button', { name: /notepad/i });
    await notepadButton.click();

    // Wait for window
    await page.waitForSelector('[aria-label*="Notepad"]', { timeout: 5000 });

    // Take screenshot
    const notepadWindow = page.locator('[aria-label*="Notepad"]').first();
    await expect(notepadWindow).toHaveScreenshot('notepad-empty.png');
  });

  test('notepad with content loaded from file', async ({ page }) => {
    // Find a markdown file icon on desktop
    const mdIcon = page.locator('[aria-label*=".md"]').first();

    if ((await mdIcon.count()) > 0) {
      await mdIcon.dblclick();

      // Wait for content to load
      await page.waitForTimeout(1500);

      const notepadWindow = page.locator('[aria-label*="Notepad"]').first();
      await expect(notepadWindow).toHaveScreenshot('notepad-with-content.png');
    } else {
      test.skip();
    }
  });

  test('notepad toolbar buttons', async ({ page }) => {
    // Open notepad from launcher
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector(
      '[aria-label="Launcher"] + *, [role="dialog"], .mantine-Popover-dropdown',
      { timeout: 5000 },
    );

    const notepadButton = page.getByRole('button', { name: /notepad/i });
    await notepadButton.click();

    await page.waitForSelector('[aria-label*="Notepad"]', { timeout: 5000 });

    // Focus on toolbar area
    const toolbar = page
      .locator('[aria-label*="Notepad"]')
      .first()
      .locator('nav, [role="toolbar"]');

    if ((await toolbar.count()) > 0) {
      await expect(toolbar).toHaveScreenshot('notepad-toolbar.png');
    }
  });
});
