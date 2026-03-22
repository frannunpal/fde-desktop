import { test, expect } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';

test.describe('File Management E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  // TODO: Fix this test - ProseMirror content not loading from seeded file
  // The file URL scheme (`Desktop/NotesAppWelcome.md`) should resolve via BASE_URL fetch
  test.skip('can open markdown file with notepad', async ({ page }) => {
    const mdIcon = page.locator('[role="button"][aria-label="NotesAppWelcome.md"]');
    await expect(mdIcon).toBeVisible({ timeout: 10000 });

    await mdIcon.dblclick();
    await page.waitForTimeout(500);

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 10000 });

    const editor = notepadWindow.locator('.ProseMirror').first();
    await editor.waitFor({ state: 'visible', timeout: 10000 });

    await page.waitForFunction(
      () => {
        const editor = document.querySelector('.ProseMirror');
        if (!editor) return false;
        const text = editor.textContent || '';
        return text.trim().length > 5;
      },
      { timeout: 20000 },
    );

    const content = await editor.textContent();
    expect(content).not.toBeNull();
    expect(content!.trim().length).toBeGreaterThan(5);
  });

  test('can open PDF file with PDF viewer', async ({ page }) => {
    const pdfIcon = page.locator('[role="button"][aria-label="CV_2026_English.pdf"]');
    await expect(pdfIcon).toBeVisible({ timeout: 10000 });

    await pdfIcon.dblclick();
    await page.waitForTimeout(1000);

    const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });
  });

  test('can open image file with image viewer', async ({ page }) => {
    const imageIcon = page.locator('[role="button"][aria-label="wallpaper.jpg"]');
    await expect(imageIcon).toBeVisible({ timeout: 10000 });

    await imageIcon.dblclick();
    await page.waitForTimeout(1000);

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 10000 });
  });

  // TODO: Fix this test - uploaded files use `fs?action=file&path=...` URL scheme
  // which is not handled by useResolvedUrl (it only converts idb:// URLs)
  test.skip('uploaded JPG opens in image viewer with visible image', async ({ page }) => {
    // Open Uploader from the Launcher
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const uploaderItem = page.getByRole('menuitem', { name: /uploader/i });
    await uploaderItem.click();

    const uploaderWindow = page.locator('[data-testid="window-uploader"]');
    await expect(uploaderWindow).toBeVisible({ timeout: 5000 });

    // Step 0 → 1: upload the wallpaper image using the file chooser
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      uploaderWindow.locator('[data-testid="uploader-select-file"]').click(),
    ]);
    await fileChooser.setFiles('public/Images/wallpaper.jpg');

    // Step 1 → 2: skip folder selection (uploads to root)
    await uploaderWindow.locator('[data-testid="uploader-skip-folder"]').click();

    // Step 2: click the Upload button
    const uploadBtn = uploaderWindow.locator('[data-testid="uploader-upload"]');
    await expect(uploadBtn).toBeVisible({ timeout: 5000 });
    await uploadBtn.click();

    // Wait for the success screen (Open File button)
    const openFileBtn = uploaderWindow.locator('[data-testid="uploader-open-file"]');
    await expect(openFileBtn).toBeVisible({ timeout: 15000 });

    // Click Open File
    await openFileBtn.click();

    // Image viewer should open
    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 5000 });

    // Wait for image to load (blob URL creation is async)
    const img = imageWindow.locator('img');
    await img.waitFor({ state: 'attached', timeout: 5000 });
  });

  test('can navigate folders in Files app', async ({ page }) => {
    const launcherButton = page.locator('[aria-label="Launcher"]');
    await launcherButton.click();
    await page.waitForSelector('[role="menu"]', { timeout: 5000 });

    const filesButton = page.getByRole('menuitem', { name: /files/i });
    await filesButton.click();

    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    const documentsFolder = page.locator('text=/documents/i').first();
    if ((await documentsFolder.count()) > 0) {
      await documentsFolder.dblclick();
      await page.waitForTimeout(500);
    }
  });
});
