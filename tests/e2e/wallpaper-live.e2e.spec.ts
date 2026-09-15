import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('Live wallpaper (WebGL shaders) — F2.6', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
  });

  test('selecting the Live module renders a shader canvas on the desktop', async ({ page }) => {
    // The Settings wallpaper module renders its OWN preview canvas, so a global
    // count is not a valid desktop assertion: check the canvas that lives
    // outside any app window (the desktop background layer).
    const canvases = page.locator('[data-testid="webgl-wallpaper"]');
    const desktopCanvas = canvases.first();

    const isInsideWindow = async () =>
      await desktopCanvas.evaluate(el => !!el.closest('[data-testid^="window-"]'));

    // Gradient (default) renders no wallpaper canvas at all.
    await expect(canvases).toHaveCount(0);

    await page.locator('[role="button"][aria-label="Settings"]').first().dblclick();
    const settings = page.locator('[data-testid="window-settings"]');
    await expect(settings).toBeVisible({ timeout: 10000 });

    // Settings sidebar → Wallpaper section.
    await settings.getByText('Wallpaper', { exact: true }).first().click();

    // Wallpaper module selector → Live.
    await settings.getByText('Live', { exact: true }).first().click();

    // A canvas now exists and the desktop one is not inside the Settings window.
    await expect(canvases.first()).toBeVisible();
    expect(await isInsideWindow()).toBe(false);

    // Switching back to Gradient removes the desktop canvas again.
    await settings.getByText('Gradient', { exact: true }).first().click();
    await expect(canvases).toHaveCount(0);
  });
});
