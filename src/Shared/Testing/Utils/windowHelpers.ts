import type { Page } from '@playwright/test';

/**
 * Cierra la ventana PDF que se abre por defecto al iniciar la aplicación
 *
 * La app abre automáticamente un PDF window cuando se carga si no hay ventanas
 * (ver App.tsx:65-66). Esto puede interferir con tests que esperan ventanas específicas.
 *
 * @param page - Playwright Page object
 *
 * @example
 * ```typescript
 * test.beforeEach(async ({ page }) => {
 *   await page.goto('/');
 *   await page.waitForLoadState('networkidle');
 *   await closeDefaultPdfWindow(page);
 * });
 * ```
 */
export async function closeDefaultPdfWindow(page: Page): Promise<void> {
  const pdfWindow = page.locator('[data-testid="window-pdf"]').first();

  if (await pdfWindow.isVisible()) {
    const closeButton = pdfWindow.locator('button[aria-label="Close"]');
    await closeButton.click();
    await page.waitForTimeout(500);
  }
}
