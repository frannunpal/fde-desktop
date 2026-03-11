import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Clipboard Operations E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);
    await page.waitForTimeout(500);
  });

  test.describe('Copy File Operations', () => {
    // Skip: Menu context timing issues - tested in CreateItemContextMenu.test.tsx
    test.skip('can copy and paste a file on desktop', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      // Copy file
      await pdfIcon.click({ button: 'right' });
      await page.waitForTimeout(300);
      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      await copyOption.click();
      await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // Paste on desktop
      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await page.waitForTimeout(300);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await page.waitForTimeout(1500);

      const allPdfIcons = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      expect(await allPdfIcons.count()).toBeGreaterThanOrEqual(2);
    });
  });

  test.describe('Cut File Operations', () => {
    test('can cut and paste a file (move)', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      const initialCount = await page
        .locator('[role="button"][aria-label="CV_2026_English.pdf"]')
        .count();

      // Cut file
      await pdfIcon.click({ button: 'right' });
      await page.waitForTimeout(300);
      const cutOption = page.getByRole('menuitem', { name: /cut/i }).first();
      await cutOption.click();
      await expect(page.getByRole('menuitem', { name: /cut/i })).not.toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(500);

      // Paste on desktop
      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await page.waitForTimeout(300);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await page.waitForTimeout(1000);

      const finalCount = await page
        .locator('[role="button"][aria-label="CV_2026_English.pdf"]')
        .count();
      expect(finalCount).toBe(initialCount);
    });
  });

  test.describe('Copy Folder with Content', () => {
    test('copying Images folder preserves content', async ({ page }) => {
      const launcherButton = page.locator('[aria-label="Launcher"]');
      await launcherButton.click();
      await page.waitForSelector('[role="menu"]', { timeout: 5000 });

      const filesButton = page.getByRole('menuitem', { name: /files/i });
      await filesButton.click();

      const filesWindow = page.locator('[data-testid="window-files"]');
      await expect(filesWindow).toBeVisible({ timeout: 5000 });

      const imagesFolder = filesWindow.locator('text=/images/i').first();
      await expect(imagesFolder).toBeVisible({ timeout: 3000 });
      await imagesFolder.click({ button: 'right' });
      await page.waitForTimeout(300);

      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      if (await copyOption.isVisible()) {
        await copyOption.click();
        await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
          timeout: 3000,
        });
        await page.waitForTimeout(500);

        const desktop = page.locator('[data-testid="desktop-area"]');
        await desktop.click({ button: 'right', position: { x: 100, y: 200 } });
        await page.waitForTimeout(300);

        const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
        if (await pasteOption.isVisible()) {
          await pasteOption.click();
          await page.waitForTimeout(500);

          const allImagesFolders = page.locator('[role="button"][aria-label="Images"]');
          expect(await allImagesFolders.count()).toBeGreaterThanOrEqual(1);
        }
      }
    });
  });

  test.describe('Clipboard State', () => {
    // Skip: Menu context timing issues - tested in CreateItemContextMenu.test.tsx
    test.skip('clipboard is cleared after cut-paste operation', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      // Cut file
      await pdfIcon.click({ button: 'right' });
      await page.waitForTimeout(300);
      const cutOption = page.getByRole('menuitem', { name: /cut/i }).first();
      await cutOption.click();
      await expect(page.getByRole('menuitem', { name: /cut/i })).not.toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(500);

      // Paste on desktop
      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await page.waitForTimeout(300);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await expect(page.getByRole('menuitem', { name: /paste/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // Try paste again - should not be available
      await desktop.click({ button: 'right', position: { x: 150, y: 450 } });
      await page.waitForTimeout(300);
      const pasteAfterMove = page.getByRole('menuitem', { name: /paste/i }).first();
      expect(await pasteAfterMove.isVisible()).toBe(false);
    });

    // Skip: Menu context timing issues - tested in CreateItemContextMenu.test.tsx
    test.skip('clipboard persists after copy operation', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      // Copy file
      await pdfIcon.click({ button: 'right' });
      await page.waitForTimeout(300);
      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      await copyOption.click();
      await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // Paste first copy
      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await page.waitForTimeout(300);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await expect(page.getByRole('menuitem', { name: /paste/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // Paste second copy - should still be available
      await desktop.click({ button: 'right', position: { x: 150, y: 450 } });
      await page.waitForTimeout(300);
      const pasteAgain = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteAgain).toBeVisible({ timeout: 3000 });
    });
  });

  test.describe('Replace Confirmation', () => {
    // Skip: Menu context timing issues - tested in CreateItemContextMenu.test.tsx
    test.skip('shows replace confirmation when pasting file with same name', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      // Copy file
      await pdfIcon.click({ button: 'right' });
      await page.waitForTimeout(300);
      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      await copyOption.click();
      await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // First paste
      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await page.waitForTimeout(300);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await expect(page.getByRole('menuitem', { name: /paste/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // Second paste - should show replace dialog
      await desktop.click({ button: 'right', position: { x: 150, y: 450 } });
      await page.waitForTimeout(300);
      const pasteOption2 = page.getByRole('menuitem', { name: /paste/i }).first();
      if (await pasteOption2.isVisible()) {
        await pasteOption2.click();
        await page.waitForTimeout(500);

        const replaceModal = page.locator('text=/replace|replaceFile/i');
        if ((await replaceModal.count()) > 0) {
          const cancelButton = page.getByRole('button', { name: /no|cancel/i }).first();
          if (await cancelButton.isVisible()) {
            await cancelButton.click();
          }
        }
      }
    });
  });
});
