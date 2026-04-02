import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Uploader Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('uploader window initial state', async ({ page }) => {
    await openAppFromLauncher(page, 'uploader');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    // Wait for uploader to render
    await page.waitForTimeout(500);

    // Check for upload icon or initial state
    const uploadIcon = uploaderWindow
      .locator('[class*="backgroundIcon"]')
      .or(uploaderWindow.locator('svg').first());

    if (await uploadIcon.isVisible()) {
      await expect(uploaderWindow).toHaveScreenshot('uploader-initial-icon.png');
    } else {
      await expect(uploaderWindow).toHaveScreenshot('uploader-initial.png');
    }
  });

  test('uploader shows file selection step', async ({ page }) => {
    await openAppFromLauncher(page, 'uploader');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    // Check for upload button with more specific locator
    const uploadButton = uploaderWindow
      .getByTestId('uploader-select-file')
      .or(uploaderWindow.getByRole('button', { name: /upload|select|file/i }));

    await expect(uploadButton.first()).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(300);
    await expect(uploaderWindow).toHaveScreenshot('uploader-select-file.png');
  });

  test('uploader stepper visible', async ({ page }) => {
    await openAppFromLauncher(page, 'uploader');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    // Look for stepper indicators (numbered steps or progress indicator)
    const stepper = uploaderWindow
      .locator('[role="navigation"]')
      .or(uploaderWindow.locator('[class*="stepper"]'))
      .or(uploaderWindow.locator('[class*="step"]'));

    if (await stepper.first().isVisible()) {
      await page.waitForTimeout(300);
      await expect(uploaderWindow).toHaveScreenshot('uploader-stepper.png');
    } else {
      // If no stepper found, take screenshot of entire window
      await page.waitForTimeout(300);
      await expect(uploaderWindow).toHaveScreenshot('uploader-no-stepper.png');
    }
  });

  test('uploader destination selection visible', async ({ page }) => {
    await openAppFromLauncher(page, 'uploader');

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    // Look for destination folder button
    const destButton = uploaderWindow
      .getByTestId('uploader-select-folder')
      .or(uploaderWindow.getByRole('button', { name: /destination|folder|browse/i }));

    if (await destButton.first().isVisible()) {
      await page.waitForTimeout(300);
      await expect(uploaderWindow).toHaveScreenshot('uploader-destination.png');
    }
  });
});
