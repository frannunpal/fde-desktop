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
 *
 * The seed field is a Mantine Autocomplete (combobox). Pressing Enter while the
 * dropdown is open selects an option instead of triggering onKeyDown. We fill
 * the input, press Escape to close the dropdown, then press Enter to trigger
 * generation via the onKeyDown handler. We also fall back to clicking the
 * generate button (blue ActionIcon with FcRefresh icon) if Enter doesn't work.
 */
export async function generateCity(page: Page, seed: string): Promise<void> {
  const win = page.locator('[data-testid="window-cities"]');

  // Find the seed input in the menu bar
  const input = win.locator('input[placeholder="City seed"]');
  
  // Use evaluate to set the value directly (avoids Mantine Autocomplete
  // disabling the input when the dropdown is open)
  await input.evaluate((el, val) => {
    const inputEl = el as HTMLInputElement;
    inputEl.disabled = false;
    // Use native input setter to trigger React onChange
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, 'value'
    )?.set;
    nativeInputValueSetter?.call(inputEl, val);
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  }, seed);
  await page.waitForTimeout(300);

  // Press Escape to close the autocomplete dropdown
  await input.press('Escape');
  await page.waitForTimeout(200);

  // Click the generate button (blue ActionIcon with FcRefresh icon)
  const generateBtn = win.locator('[data-testid="generate-city-btn"]');
  await generateBtn.click({ force: true });
  
  // Wait for canvas to appear (it should already exist)
  await page.waitForTimeout(500);

  // Wait for generation to complete
  await page.waitForTimeout(3000);
  
  // Wait for any loading overlay to disappear after generation
  const overlay = win.locator('.mantine-LoadingOverlay-overlay');
  try {
    await overlay.waitFor({ state: 'hidden', timeout: 60000 });
  } catch {
    // Overlay might not exist, that's fine
  }
  
  // Extra wait for 3D scene to fully render after overlay disappears
  await page.waitForTimeout(2000);
}

/**
 * Switch between 2D, 3D, and Debug views.
 * Only clicks if not already in that view (idempotent).
 */
export async function switchView(page: Page, view: '2D' | '3D' | 'Debug'): Promise<void> {
  const window = page.locator('[data-testid="window-cities"]');
  
  // Find the radio input for this view
  const radioValue = view.toLowerCase(); // '2d', '3d'
  const radioInput = window.locator(`input[type="radio"][value="${radioValue}"]`);
  
  // Check if already selected
  const isChecked = await radioInput.isChecked().catch(() => false);
  
  if (!isChecked) {
    // Use evaluate to click the label programmatically (bypasses Mantine LoadingOverlay
    // which has pointer-events: auto and intercepts even force:true clicks)
    await page.evaluate((mode: string) => {
      const input = document.querySelector(`input[type="radio"][value="${mode}"]`) as HTMLInputElement | null;
      if (input) {
        input.click();
      }
    }, radioValue);
    
    // Wait for view transition - WebGL needs more time to initialize
    await page.waitForTimeout(1500);
    
    // For 3D view, wait for canvas to be recreated
    if (view !== '2D') {
      await page.waitForTimeout(2000);
    }
  }
}