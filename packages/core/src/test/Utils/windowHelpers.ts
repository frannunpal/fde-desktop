import type { Locator, Page } from '@playwright/test';

/**
 * Cierra TODAS las ventanas Welcome que puedan estar abiertas.
 *
 * La app abre automáticamente la ventana Welcome cuando se carga si no hay ventanas
 * (ver App.tsx). En tests con page.reload() puede haber múltiples ventanas acumuladas.
 *
 * Usa force:true para evitar problemas con elementos que interceptan clicks.
 *
 * @param page - Playwright Page object
 */
export async function closeDefaultWelcomeWindow(page: Page): Promise<void> {
  const welcomeWindows = page.locator('[data-testid="window-welcome"]');

  // Try to close any visible welcome windows without blocking forever
  const closeButtons = await welcomeWindows.locator('button[aria-label="Close"]').all();
  for (const btn of closeButtons) {
    try {
      const isClosed = page.isClosed();
      if (isClosed) return;
    } catch {
      return; // page context destroyed
    }
    await btn.click({ force: true, timeout: 1000 }).catch(() => {});
  }

  // Wait briefly for any stragglers to detach (guard against closed page)
  try {
    if (!page.isClosed()) await page.waitForTimeout(150);
  } catch {
    /* page gone, nothing to do */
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
