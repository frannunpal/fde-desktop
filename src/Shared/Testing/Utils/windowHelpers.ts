import type { Locator, Page } from '@playwright/test';

/**
 * Cierra la ventana Welcome que se abre por defecto al iniciar la aplicación
 *
 * La app abre automáticamente la ventana Welcome cuando se carga si no hay ventanas
 * (ver App.tsx:68). Esto puede interferir con tests que esperan ventanas específicas.
 *
 * @param page - Playwright Page object
 *
 * @example
 * ```typescript
 * test.beforeEach(async ({ page }) => {
 *   await page.goto('/');
 *   await page.waitForLoadState('networkidle');
 *   await closeDefaultWelcomeWindow(page);
 * });
 * ```
 */
export async function closeDefaultWelcomeWindow(page: Page): Promise<void> {
  const welcomeWindows = page.locator('[data-testid="window-welcome"]');
  const count = await welcomeWindows.count();

  // Close all welcome windows (there might be more than one from previous tests)
  for (let i = 0; i < count; i++) {
    const welcomeWindow = page.locator('[data-testid="window-welcome"]').first();
    if (await welcomeWindow.isVisible()) {
      const closeButton = welcomeWindow.locator('button[aria-label="Close"]');
      await closeButton.click();
      await page.waitForTimeout(300);
    }
  }
}

/**
 * @deprecated Use closeDefaultWelcomeWindow instead
 */
export async function closeDefaultPdfWindow(page: Page): Promise<void> {
  await closeDefaultWelcomeWindow(page);
}

/**
 * Closes all open windows on the desktop.
 *
 * Iterates in reverse order to avoid index-shift issues as windows are removed from the DOM.
 * Use this in beforeEach to ensure test isolation when previous tests may leave windows open.
 *
 * @param page - Playwright Page object
 */
export async function closeAllWindows(page: Page): Promise<void> {
  const windows = page.locator('[data-testid^="window-"]');
  const all: Locator[] = await windows.all().catch(() => []);
  for (let i = all.length - 1; i >= 0; i--) {
    const win = all[i];
    const isVisible = await win.isVisible().catch(() => false);
    if (isVisible) {
      const closeButton = win.locator('[aria-label="Close"]').first();
      await closeButton.click().catch(() => {});
      await win.waitFor({ state: 'detached', timeout: 2000 }).catch(() => {});
    }
  }
}
