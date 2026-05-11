/**
 * Cities E2E/Visual Test Helpers
 *
 * Utilities for testing Cities app with Playwright.
 */

import type { Page } from '@playwright/test';
import { openAppFromLauncher } from '@fde-desktop/fde-core-playwright';

/**
 * Open the Cities app from the launcher.
 */
export async function openCitiesApp(page: Page): Promise<void> {
  await openAppFromLauncher(page, 'cities');

  // Wait for window to appear
  await page.waitForSelector('[data-testid="window-cities"]', { timeout: 10000 });
  
  // Wait for the seed input to be visible (placeholder: "City seed")
  await page.waitForSelector('[data-testid="window-cities"] input[placeholder="City seed"]', { timeout: 5000 });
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

  // Wait for canvas to appear (it should already exist)
  await page.waitForTimeout(500);
  
  // Wait for generation to complete
  await page.waitForTimeout(3000);
}

/**
 * Switch between 2D, 3D, and Debug views.
 * Only clicks if not already in that view (idempotent).
 */
export async function switchView(page: Page, view: '2D' | '3D' | 'Debug'): Promise<void> {
  const window = page.locator('[data-testid="window-cities"]');
  
  // Find the radio input for this view
  const radioValue = view.toLowerCase(); // '2d', '3d', 'debug'
  const radioInput = window.locator(`input[type="radio"][value="${radioValue}"]`);
  
  // Check if already selected
  const isChecked = await radioInput.isChecked();
  
  if (!isChecked) {
    // Mantine SegmentedControl may have overlay blocking clicks
    // Use force: true to bypass actionability checks
    const radioGroup = window.locator('[role="radiogroup"]');
    const labels = radioGroup.locator('label');
    const labelIndex = view === '2D' ? 0 : view === '3D' ? 1 : 2;
    await labels.nth(labelIndex).click({ force: true });
    
    // Wait for view transition - WebGL needs more time to initialize
    await page.waitForTimeout(1500);
    
    // For 3D/Debug views, wait for canvas to be recreated
    if (view !== '2D') {
      await page.waitForTimeout(2000);
    }
  }
}