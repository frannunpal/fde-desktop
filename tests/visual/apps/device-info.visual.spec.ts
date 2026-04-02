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
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    await page.waitForTimeout(500);

    await expect(deviceInfoWindow).toHaveScreenshot('device-info-window.png');
  });

  test('device info shows runtime environment section', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    const runtimeHeading = deviceInfoWindow.getByText(/runtime environment/i);
    await expect(runtimeHeading).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(300);
    await expect(deviceInfoWindow).toHaveScreenshot('device-info-runtime.png');
  });

  test('device info shows device detection section', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    const deviceHeading = deviceInfoWindow.getByText(/device detection/i);
    await expect(deviceHeading).toBeVisible({ timeout: 3000 });

    await page.waitForTimeout(300);
    await expect(deviceInfoWindow).toHaveScreenshot('device-info-detection.png');
  });
});
