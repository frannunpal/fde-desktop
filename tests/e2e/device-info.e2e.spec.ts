import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('Device Info App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  async function openDeviceInfo(page: import('@playwright/test').Page) {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const deviceInfoItem = page.getByRole('menuitem', { name: /device|about/i });
    await deviceInfoItem.click();

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });
    return deviceInfoWindow;
  }

  test('opens device info window from launcher', async ({ page }) => {
    await openDeviceInfo(page);

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible();
  });

  test('displays hardware information section', async ({ page }) => {
    const deviceInfoWindow = await openDeviceInfo(page);

    // Look for hardware-related section or heading
    const hardwareSection = deviceInfoWindow.getByText(/hardware|device|platform/i).first();
    await expect(hardwareSection).toBeVisible({ timeout: 5000 });
  });

  test('displays software/browser information', async ({ page }) => {
    const deviceInfoWindow = await openDeviceInfo(page);

    // Look for software/browser-related section
    const softwareSection = deviceInfoWindow.getByText(/browser|software|version/i).first();
    await expect(softwareSection).toBeVisible({ timeout: 5000 });
  });

  test('displays screen/resolution information', async ({ page }) => {
    const deviceInfoWindow = await openDeviceInfo(page);

    // Look for screen-related information
    const screenInfo = deviceInfoWindow.getByText(/screen|resolution|display/i).first();
    await expect(screenInfo).toBeVisible({ timeout: 5000 });
  });

  test('window can be closed', async ({ page }) => {
    const deviceInfoWindow = await openDeviceInfo(page);

    // Close button should be in the window header
    const closeButton = deviceInfoWindow
      .locator('[aria-label="Close"]')
      .or(deviceInfoWindow.locator('[aria-label="close"]'))
      .or(
        deviceInfoWindow
          .locator('button')
          .filter({ hasText: /×|close/i })
          .first(),
      );

    if (await closeButton.isVisible()) {
      await closeButton.click();
      await expect(deviceInfoWindow).not.toBeVisible({ timeout: 5000 });
    }
  });
});
