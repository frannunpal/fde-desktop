import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Device Info App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  test('opens device info window from launcher', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });
  });

  test('displays runtime environment section', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    // Look for Runtime Environment section
    const runtimeSection = deviceInfoWindow.getByText(/runtime environment/i).first();
    await expect(runtimeSection).toBeVisible({ timeout: 5000 });
  });

  test('displays device detection section', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    // Look for Device Detection section
    const deviceSection = deviceInfoWindow.getByText(/device detection/i).first();
    await expect(deviceSection).toBeVisible({ timeout: 5000 });
  });

  test('displays viewport information', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    // Look for viewport-related information
    const viewportInfo = deviceInfoWindow.getByText(/viewportWidth|viewportHeight/i).first();
    await expect(viewportInfo).toBeVisible({ timeout: 5000 });
  });

  test('window can be closed', async ({ page }) => {
    await openAppFromLauncher(page, 'device-info');

    const deviceInfoWindow = page.locator('[data-testid="window-device-info"]');
    await expect(deviceInfoWindow).toBeVisible({ timeout: 10000 });

    const closeButton = deviceInfoWindow.getByLabel(/close/i);
    await closeButton.click();
    await expect(deviceInfoWindow).not.toBeVisible({ timeout: 5000 });
  });
});
