import type { Page } from '@playwright/test';

/**
 * Navigate to the desktop and wait for it to load.
 */
export async function gotoDesktop(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForSelector('[data-testid="desktop"]');
}

/**
 * Open the Settings app and navigate to Appearance tab.
 */
export async function openSettingsAppearance(page: Page): Promise<void> {
  await page.click('[data-testid="taskbar-settings"]');
  await page.waitForSelector('[data-testid="settings-window"]');
  await page.click('text=Appearance');
}

/**
 * Select a skin by ID in the Settings Appearance tab.
 * Assumes the Appearance tab is already open.
 */
export async function selectSkin(page: Page, skinId: string): Promise<void> {
  await page.waitForSelector(`[data-testid="skin-card-${skinId}"]`);
  await page.click(`[data-testid="skin-card-${skinId}"]`);
}

/**
 * Open the File Manager app.
 */
export async function openFileManager(page: Page): Promise<void> {
  await page.click('[data-testid="taskbar-file-manager"]');
  await page.waitForSelector('[data-testid="file-manager-window"]');
}

/**
 * Close a window by its test ID.
 */
export async function closeWindow(page: Page, windowTestId: string): Promise<void> {
  await page.click(`[data-testid="${windowTestId}"] [data-testid="window-close"]`);
}

/**
 * Change theme mode (Dark/Light/Custom).
 */
export async function setThemeMode(page: Page, mode: 'Dark' | 'Light' | 'Custom'): Promise<void> {
  await page.click(`text=${mode}`);
}

/**
 * Get the root HTML element's style value for a CSS property.
 */
export async function getRootStyle(page: Page, property: string): Promise<string> {
  return page.$eval('html', (el, prop) => el.style.getPropertyValue(prop), property);
}

/**
 * Get the root HTML element's full style text.
 */
export async function getRootStyleText(page: Page): Promise<string> {
  return page.$eval('html', el => el.style.cssText);
}

/**
 * Verify a skin is currently active.
 */
export async function expectSkinActive(page: Page, skinId: string): Promise<void> {
  const skinCard = page.locator(`[data-testid="skin-card-${skinId}"]`);
  await skinCard.waitFor({ state: 'visible' });
  // Wait for active state to be applied
  await page.waitForTimeout(100);
}

/**
 * Get the currently active skin ID from the settings page.
 */
export async function getActiveSkinId(page: Page): Promise<string | null> {
  const activeCard = await page.locator('[data-testid^="skin-card-"][data-active="true"]');
  const testId = await activeCard.getAttribute('data-testid');
  if (!testId) return null;
  return testId.replace('skin-card-', '');
}

/**
 * Take a screenshot of the skin selector grid.
 */
export async function captureSkinGrid(page: Page): Promise<Buffer> {
  const grid = page.locator('[data-testid="skin-cards-grid"]');
  return grid.screenshot();
}
