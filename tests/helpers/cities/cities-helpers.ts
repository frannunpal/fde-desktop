/**
 * Cities E2E/Visual Test Helpers
 *
 * Utilities for testing Cities app with Playwright.
 */

import type { Page } from '@playwright/test';

/**
 * Open the Cities app from the launcher.
 */
export async function openCitiesApp(page: Page): Promise<void> {
  // Click on Cities launcher icon (using the registered app id)
  const citiesIcon = page.locator('[role="button"][aria-label*="Cities"]').first();
  await citiesIcon.dblclick();

  // Wait for window to appear
  await page.waitForSelector('[data-testid="window-cities"]', { timeout: 10000 });
}

/**
 * Generate a city with the given seed.
 * Assumes Cities app is already open.
 */
export async function generateCity(page: Page, seed: string): Promise<void> {
  const window = page.locator('[data-testid="window-cities"]');

  // Find the seed input in the menu bar
  const input = window.locator('input[placeholder="City seed"]');
  await input.clear();
  await input.fill(seed);
  await input.press('Enter');

  // Wait for canvas to appear (indicates generation started)
  await page.waitForSelector('[data-testid="window-cities"] canvas', { timeout: 30000 });

  // Wait for generation to complete (canvas should be stable)
  // Progress overlay disappears when done
  await page.waitForTimeout(3000);
}

/**
 * Switch between 2D, 3D, and Debug views.
 */
export async function switchView(page: Page, view: '2D' | '3D' | 'Debug'): Promise<void> {
  const segmentedControl = page.locator('[data-testid="window-cities"] [role="radiogroup"]');
  await segmentedControl.getByText(view, { exact: true }).click();
  await page.waitForTimeout(500);
}
