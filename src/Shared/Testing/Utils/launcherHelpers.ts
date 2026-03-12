import type { Page } from '@playwright/test';

/**
 * Opens the launcher panel
 */
export async function openLauncher(page: Page): Promise<void> {
  const launcher = page.locator('[aria-label="Launcher"]');
  await launcher.click();
  await page.waitForSelector('[role="menu"][aria-label="App launcher"]', { timeout: 5000 });
}

/**
 * Closes the launcher panel
 */
export async function closeLauncher(page: Page): Promise<void> {
  const launcher = page.locator('[aria-label="Launcher"]');
  const isExpanded = await launcher.getAttribute('aria-expanded');
  if (isExpanded === 'true') {
    await launcher.click();
    await page.waitForTimeout(100);
  }
}

/**
 * Opens an app from the launcher by searching for it
 */
export async function openAppFromLauncher(page: Page, appName: string): Promise<void> {
  await openLauncher(page);

  const searchInput = page.getByPlaceholder(/search/i);
  await searchInput.fill(appName);
  await page.waitForTimeout(100);

  const appButton = page.getByRole('menuitem', { name: new RegExp(appName, 'i') });
  await appButton.click();
}

/**
 * Searches for an app in the launcher (without opening it)
 */
export async function searchInLauncher(page: Page, query: string): Promise<void> {
  await openLauncher(page);

  const searchInput = page.getByPlaceholder(/search/i);
  await searchInput.fill(query);
  await page.waitForTimeout(100);
}

/**
 * Clears the launcher search input
 */
export async function clearLauncherSearch(page: Page): Promise<void> {
  const searchInput = page.getByPlaceholder(/search/i);
  await searchInput.clear();
  await page.waitForTimeout(50);
}

/**
 * Gets all visible app names in the launcher
 */
export async function getVisibleAppsInLauncher(page: Page): Promise<string[]> {
  const appButtons = await page.getByRole('menuitem').all();
  const appNames: string[] = [];
  for (const button of appButtons) {
    const text = await button.textContent();
    if (text) {
      appNames.push(text.trim());
    }
  }
  return appNames;
}
