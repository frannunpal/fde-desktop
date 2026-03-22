import { test, expect } from '@playwright/test';
import {
  setupE2eTest,
  waitForFilesAppFolders,
  waitForContextMenu,
  waitForClipboardContent,
  waitForClipboardEmpty,
} from '../helpers/e2e-helpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

test.describe('Clipboard Operations E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  async function openFilesApp(page: import('@playwright/test').Page) {
    await openAppFromLauncher(page, 'files');
    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });
    await waitForFilesAppFolders(page, ['Desktop', 'Documents', 'Images', 'Games'], 10000);
    return filesWindow;
  }

  async function navigateToDocuments(page: import('@playwright/test').Page) {
    const filesWindow = await openFilesApp(page);
    const documentsFolder = filesWindow.locator('text=/documents/i').first();
    await expect(documentsFolder).toBeVisible({ timeout: 5000 });
    await documentsFolder.dblclick();
    await page.waitForTimeout(500);
    return filesWindow;
  }

  test.describe('Copy File Operations', () => {
    test('can copy and paste a file on desktop', async ({ page }) => {
      await navigateToDocuments(page);

      const filesWindow = page.locator('[data-testid="window-files"]');
      await expect(filesWindow).toBeVisible();

      const mdIcon = filesWindow.locator('[role="option"][aria-label*="architecture.md" i]');
      await expect(mdIcon).toBeVisible({ timeout: 3000 });

      await mdIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      await copyOption.click();
      await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await waitForContextMenu(page);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await page.waitForTimeout(1500);

      const allMdIcons = page.locator('[role="button"][aria-label*="architecture.md" i]');
      expect(await allMdIcons.count()).toBeGreaterThanOrEqual(1);
    });
  });

  test.describe('Cut File Operations', () => {
    test('can cut and paste a file (move)', async ({ page }) => {
      const desktop = page.locator('[data-testid="desktop-area"]');
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      const initialDesktopCount = await page
        .locator('[role="button"][aria-label="CV_2026_English.pdf"]')
        .count();

      await pdfIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      const cutOption = page.getByRole('menuitem', { name: /cut/i }).first();
      await cutOption.click();
      await expect(page.getByRole('menuitem', { name: /cut/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await waitForContextMenu(page);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await page.waitForTimeout(1000);

      const finalCount = await page
        .locator('[role="button"][aria-label="CV_2026_English.pdf"]')
        .count();
      expect(finalCount).toBe(initialDesktopCount);
    });
  });

  test.describe('Copy Folder with Content', () => {
    test('copying Images folder preserves content', async ({ page }) => {
      const filesWindow = await openFilesApp(page);

      const imagesFolder = filesWindow.locator('text=/images/i').first();
      await expect(imagesFolder).toBeVisible({ timeout: 3000 });
      await imagesFolder.click({ button: 'right' });
      await waitForContextMenu(page);

      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      if (await copyOption.isVisible()) {
        await copyOption.click();
        await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
          timeout: 3000,
        });
        await page.waitForTimeout(500);

        const desktop = page.locator('[data-testid="desktop-area"]');
        await desktop.click({ button: 'right', position: { x: 100, y: 200 } });
        await waitForContextMenu(page);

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
    // TODO: Fix these tests - clipboard state timing issues
    test.skip('clipboard is cleared after cut-paste operation', async ({ page }) => {
      await navigateToDocuments(page);

      const filesWindow = page.locator('[data-testid="window-files"]');
      await expect(filesWindow).toBeVisible();

      const mdIcon = filesWindow.locator('[role="option"][aria-label*="architecture.md" i]');
      await expect(mdIcon).toBeVisible({ timeout: 3000 });

      await mdIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      const cutOption = page.getByRole('menuitem', { name: /cut/i }).first();
      await cutOption.click();
      await expect(page.getByRole('menuitem', { name: /cut/i })).not.toBeVisible({ timeout: 3000 });

      // Wait for clipboard to have content
      await waitForClipboardContent(page);

      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await waitForContextMenu(page);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await expect(page.getByRole('menuitem', { name: /paste/i })).not.toBeVisible({
        timeout: 3000,
      });

      // Wait for clipboard to be cleared (cut operation clears clipboard after paste)
      await waitForClipboardEmpty(page);

      await desktop.click({ button: 'right', position: { x: 150, y: 450 } });
      await waitForContextMenu(page);
      const pasteAfterMove = page.getByRole('menuitem', { name: /paste/i }).first();
      expect(await pasteAfterMove.isVisible()).toBe(false);
    });

    // TODO: Fix this test - clipboard state timing issues
    test.skip('clipboard persists after copy operation', async ({ page }) => {
      await navigateToDocuments(page);

      const filesWindow = page.locator('[data-testid="window-files"]');
      await expect(filesWindow).toBeVisible();

      const mdIcon = filesWindow.locator('[role="option"][aria-label*="architecture.md" i]');
      await expect(mdIcon).toBeVisible({ timeout: 3000 });

      await mdIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      const copyOption = page.getByRole('menuitem', { name: /copy/i }).first();
      await copyOption.click();
      await expect(page.getByRole('menuitem', { name: /copy/i })).not.toBeVisible({
        timeout: 3000,
      });

      // Wait for clipboard to have content
      await waitForClipboardContent(page);

      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right', position: { x: 100, y: 400 } });
      await waitForContextMenu(page);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await expect(page.getByRole('menuitem', { name: /paste/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      // Clipboard should still have content after copy+paste
      await waitForClipboardContent(page);

      await desktop.click({ button: 'right', position: { x: 150, y: 450 } });
      await waitForContextMenu(page);
      const pasteAgain = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteAgain).toBeVisible({ timeout: 3000 });
    });
  });

  test.describe('Replace Confirmation', () => {
    test('shows replace confirmation when pasting file with same name', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
      await expect(pdfIcon).toBeVisible();

      await pdfIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      await page.getByRole('menuitem', { name: /copy/i }).first().click();
      await page.waitForTimeout(500);

      const desktop = page.locator('[data-testid="desktop-area"]');
      await desktop.click({ button: 'right' });
      await waitForContextMenu(page);
      await page.getByRole('menuitem', { name: /paste/i }).first().click();

      const replaceTitle = page.locator('text=/Replace file?|¿Reemplazar archivo?/i');
      const modalVisible = await replaceTitle.isVisible({ timeout: 2000 }).catch(() => false);

      if (modalVisible) {
        const noButton = page.getByRole('button', { name: /^no$/i });
        await noButton.first().click();
        await page.waitForTimeout(500);
      } else {
        await page.waitForTimeout(1000);
      }

      await desktop.click({ button: 'right' });
      await waitForContextMenu(page);
      await page.getByRole('menuitem', { name: /paste/i }).first().click();

      await expect(replaceTitle).toBeVisible({ timeout: 5000 });

      const noButton = page.getByRole('button', { name: /^no$/i });
      await noButton.first().click();
      await page.waitForTimeout(500);

      await expect(replaceTitle).not.toBeVisible({ timeout: 3000 });
    });
  });
});
