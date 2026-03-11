import type { Page } from '@playwright/test';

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
  const welcomeWindow = page.locator('[data-testid="window-welcome"]');

  if (await welcomeWindow.isVisible()) {
    const closeButton = welcomeWindow.locator('button[aria-label="Close"]');
    await closeButton.click();
    await page.waitForTimeout(500);
  }
}

/**
 * @deprecated Use closeDefaultWelcomeWindow instead
 */
export async function closeDefaultPdfWindow(page: Page): Promise<void> {
  await closeDefaultWelcomeWindow(page);
}
