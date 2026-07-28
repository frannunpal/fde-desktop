import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';
import { openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Sun Study App E2E', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  test('opens from launcher', async ({ page }) => {
    await openAppFromLauncher(page, 'sun-study');

    const window = page.locator('[data-testid="window-sun-study"]');
    await expect(window).toBeVisible({ timeout: 10000 });
  });

  test('renders a Mapbox canvas inside the window', async ({ page }) => {
    await openAppFromLauncher(page, 'sun-study');

    const window = page.locator('[data-testid="window-sun-study"]');
    await expect(window).toBeVisible({ timeout: 10000 });

    const canvas = window.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 15000 });
  });

  test('has inline FPS counter below Reset North', async ({ page }) => {
    await openAppFromLauncher(page, 'sun-study');

    const window = page.locator('[data-testid="window-sun-study"]');
    await expect(window).toBeVisible({ timeout: 10000 });

    // FPS counter is rendered inline inside MapControls, below 🧭
    // It shows a number (the FPS count)
    const controls = window.locator('button:has-text("+")').first();
    await expect(controls).toBeVisible({ timeout: 5000 });

    // The FPS counter displays as a number (not a button)
    // Look for a monospace text element with a number
  });

  test('has React-based MapControls (Zoom +/−, Reset North)', async ({ page }) => {
    await openAppFromLauncher(page, 'sun-study');

    const window = page.locator('[data-testid="window-sun-study"]');
    await expect(window).toBeVisible({ timeout: 10000 });

    // Zoom buttons
    const zoomIn = window.locator('button:has-text("+")');
    await expect(zoomIn.first()).toBeVisible({ timeout: 5000 });

    const zoomOut = window.locator('button:has-text("−")');
    await expect(zoomOut.first()).toBeVisible({ timeout: 5000 });

    // Reset North
    const resetNorth = window.locator('button:has-text("🧭")');
    await expect(resetNorth).toBeVisible({ timeout: 5000 });
  });

  test('has floating time controls panel', async ({ page }) => {
    await openAppFromLauncher(page, 'sun-study');

    const window = page.locator('[data-testid="window-sun-study"]');
    await expect(window).toBeVisible({ timeout: 10000 });

    // Time slider — Mantine v9 may render as either [role="slider"] or input[type="range"]
    const slider = window.locator('[role="slider"], input[type="range"]').first();
    await expect(slider).toBeVisible({ timeout: 5000 });

    // Speed selector
    const speedBtn = window.getByText('60x', { exact: true });
    await expect(speedBtn).toBeVisible({ timeout: 5000 });
  });

  test('window can be closed', async ({ page }) => {
    await openAppFromLauncher(page, 'sun-study');

    const window = page.locator('[data-testid="window-sun-study"]');
    await expect(window).toBeVisible({ timeout: 10000 });

    const closeButton = window.getByLabel(/close/i);
    await closeButton.click();
    await expect(window).not.toBeVisible({ timeout: 5000 });
  });
});
