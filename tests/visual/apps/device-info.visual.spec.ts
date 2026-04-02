import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../../src/Shared/Testing/Utils/windowHelpers';
import { openAppFromLauncher } from '../../../src/Shared/Testing/Utils/launcherHelpers';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

test.describe('Device Info Visual', () => {
  test.beforeEach(async ({ page }) => {
    await clearBrowserCache(page);

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  test('device info window displays system information', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 5000 });

    // Wait for device info to load
    await page.waitForTimeout(500);

    await expect(deviceInfoWindow).toHaveScreenshot('device-info-window.png');
  });

  test('device info shows hardware section', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 5000 });

    // Check for Hardware section
    const hardwareHeading = deviceInfoWindow.getByText(/hardware/i);
    await expect(hardwareHeading).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(300);
    await expect(deviceInfoWindow).toHaveScreenshot('device-info-hardware.png');
  });

  test('device info shows software section', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 5000 });

    // Check for Software section
    const softwareHeading = deviceInfoWindow.getByText(/software/i);
    await expect(softwareHeading).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(300);
    await expect(deviceInfoWindow).toHaveScreenshot('device-info-software.png');
  });
});
