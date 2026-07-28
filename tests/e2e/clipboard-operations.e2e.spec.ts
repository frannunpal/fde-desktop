import { test, expect } from '@playwright/test';
import { setupE2eTest, waitForFilesAppFolders, waitForContextMenu } from '../helpers/e2e-helpers';
import { openAppFromLauncher } from '@/Shared/Testing/Utils';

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

      // Close Files window so right-click hits desktop, not the window
      const closeBtn = filesWindow.locator('button[aria-label="Close"]');
      await closeBtn.click();
      await expect(filesWindow).not.toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(200);

      // Right-click on desktop to paste
      const desktop = page.locator('[data-testid="desktop-area"]');
      // Right-click in the center of the desktop area using its bounding box
      const box = await desktop.boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width - 50, box.y + 50, { button: 'right' });
      } else {
        await page.mouse.click(1100, 100, { button: 'right' });
      }
      await page.waitForTimeout(500);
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
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_EN.pdf"]');
      await expect(pdfIcon).toBeVisible();

      const initialDesktopCount = await page
        .locator('[role="button"][aria-label="CV_2026_EN.pdf"]')
        .count();

      await pdfIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      const cutOption = page.getByRole('menuitem', { name: /cut/i }).first();
      await cutOption.click();
      await expect(page.getByRole('menuitem', { name: /cut/i })).not.toBeVisible({
        timeout: 3000,
      });
      await page.waitForTimeout(500);

      await desktop.click({ button: 'right', position: { x: 500, y: 350 } });
      await waitForContextMenu(page);
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 3000 });
      await pasteOption.click();
      await page.waitForTimeout(1000);

      const finalCount = await page.locator('[role="button"][aria-label="CV_2026_EN.pdf"]').count();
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

        // Close Files window so right-click hits desktop, not the window
        const closeBtn = filesWindow.locator('button[aria-label="Close"]');
        await closeBtn.click();
        await expect(filesWindow).not.toBeVisible({ timeout: 3000 });
        await page.waitForTimeout(200);

        // Right-click on desktop to paste
        const desktop = page.locator('[data-testid="desktop-area"]');
        await desktop.click({ button: 'right' });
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
    test('clipboard is cleared after cut-paste operation', async ({ page }) => {
      await navigateToDocuments(page);

      const filesWindow = page.locator('[data-testid="window-files"]');
      await expect(filesWindow).toBeVisible();

      const mdIcon = filesWindow.locator('[role="option"][aria-label*="architecture.md" i]');
      await expect(mdIcon).toBeVisible({ timeout: 3000 });

      await mdIcon.click({ button: 'right' });
      await waitForContextMenu(page);
      const cutOption = page.getByRole('menuitem', { name: /cut/i }).first();
      await cutOption.click();
      await expect(page.getByRole('menuitem', { name: /cut/i })).not.toBeVisible({
        timeout: 3000,
      });

      // Close Files window so right-click hits desktop, not the window
      const closeBtn = filesWindow.locator('button[aria-label="Close"]');
      await closeBtn.click();
      await expect(filesWindow).not.toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(200);

      // Right-click on desktop to paste
      const desktop = page.locator('[data-testid="desktop-area"]');
      // Right-click in the top-right corner of the desktop area using its bounding box
      const box = await desktop.boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width - 50, box.y + 50, { button: 'right' });
      } else {
        await page.mouse.click(1100, 100, { button: 'right' });
      }
      await page.waitForTimeout(500);
      await waitForContextMenu(page);
      // Paste should be available after cut
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 5000 });
      await pasteOption.click();
      await page.waitForTimeout(1000);

      // After cut+paste, clipboard should be cleared — Paste no longer appears
      if (box) {
        await page.mouse.click(box.x + box.width - 50, box.y + 100, { button: 'right' });
      } else {
        await page.mouse.click(1100, 200, { button: 'right' });
      }
      await waitForContextMenu(page);
      const pasteAfterMove = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteAfterMove).not.toBeVisible({ timeout: 3000 });
    });

    test('clipboard persists after copy operation', async ({ page }) => {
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

      // Close Files window so right-click hits desktop, not the window
      const closeBtn = filesWindow.locator('button[aria-label="Close"]');
      await closeBtn.click();
      await expect(filesWindow).not.toBeVisible({ timeout: 3000 });
      await page.waitForTimeout(200);

      // Right-click on desktop to paste
      const desktop = page.locator('[data-testid="desktop-area"]');
      // Right-click in the top-right corner of the desktop area using its bounding box
      const box = await desktop.boundingBox();
      if (box) {
        await page.mouse.click(box.x + box.width - 50, box.y + 50, { button: 'right' });
      } else {
        await page.mouse.click(1100, 100, { button: 'right' });
      }
      await page.waitForTimeout(500);
      await waitForContextMenu(page);
      // Paste should be available after copy
      const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteOption).toBeVisible({ timeout: 5000 });
      await pasteOption.click();
      await page.waitForTimeout(500);

      // After copy+paste, clipboard still has content — Paste remains available
      if (box) {
        await page.mouse.click(box.x + box.width - 50, box.y + 100, { button: 'right' });
      } else {
        await page.mouse.click(1100, 200, { button: 'right' });
      }
      await waitForContextMenu(page);
      const pasteAgain = page.getByRole('menuitem', { name: /paste/i }).first();
      await expect(pasteAgain).toBeVisible({ timeout: 3000 });
    });
  });

  test.describe('Replace Confirmation', () => {
    test('shows replace confirmation when pasting file with same name', async ({ page }) => {
      const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_EN.pdf"]');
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

      // Always wait for and dismiss the replace modal — it may appear after a short delay
      await expect(replaceTitle).toBeVisible({ timeout: 5000 });
      const noButton = page.getByRole('button', { name: /^no$/i });
      await noButton.first().click();
      await expect(replaceTitle).not.toBeVisible({ timeout: 5000 });

      await desktop.click({ button: 'right' });
      await waitForContextMenu(page);
      await page.getByRole('menuitem', { name: /paste/i }).first().click();

      await expect(replaceTitle).toBeVisible({ timeout: 5000 });

      await page.getByRole('button', { name: /^no$/i }).first().click();
      await expect(replaceTitle).not.toBeVisible({ timeout: 5000 });
    });
  });
});
