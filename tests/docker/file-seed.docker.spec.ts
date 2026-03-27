import { test, expect } from '@playwright/test';

test.describe('Docker: File Seed', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Restore seed files to Desktop if they were moved by other tests
    const seedFiles = ['NotesAppWelcome.md', 'CV_2026_English.pdf', 'wallpaper.jpg'];
    for (const seed of seedFiles) {
      const desktopFiles = await page.request
        .get('http://localhost:5173/api/fs?action=readdir&path=/Desktop')
        .then(r => r.json() as Promise<{ name: string }[]>)
        .catch(() => [] as { name: string }[]);
      if (!desktopFiles.some((f: { name: string }) => f.name === seed)) {
        await page.request
          .get(
            `http://localhost:5173/api/fs?action=move&oldPath=${encodeURIComponent(`/Documents/${seed}`)}&newPath=${encodeURIComponent(`/Desktop/${seed}`)}`,
          )
          .catch(() => {});
      }
    }
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
  });

  async function closeWelcomeApp(page: import('@playwright/test').Page) {
    const welcomeWindow = page.locator('[data-testid="window-welcome"]');
    const isWelcomeVisible = await welcomeWindow.isVisible().catch(() => false);
    if (isWelcomeVisible) {
      const closeButton = welcomeWindow.locator('[aria-label="Close"]').first();
      await closeButton.click().catch(() => {});
      await page.waitForTimeout(300);
    }
  }

  test('folders exist after seed', async ({ page }) => {
    await closeWelcomeApp(page);

    const filesIcon = page.locator('[aria-label*="Files"]').first();
    await filesIcon.dblclick();

    await page.waitForSelector('[data-testid="window-files"], [data-windowid]', {
      timeout: 10000,
    });

    await page.waitForTimeout(300);

    const expectedFolders = ['Desktop', 'Documents', 'Images', 'Games'];

    for (const folder of expectedFolders) {
      const folderElement = page.locator(`text="${folder}"`).first();
      await expect(folderElement, `Folder ${folder} should exist`).toBeVisible({
        timeout: 10000,
      });
    }
  });

  test('seeded files exist in Desktop', async ({ page }) => {
    await closeWelcomeApp(page);

    const desktopFiles = ['CV_2026_English.pdf', 'NotesAppWelcome.md', 'wallpaper.jpg'];

    for (const file of desktopFiles) {
      const icon = page.locator(`[aria-label*="${file}"]`);
      await expect(icon, `File ${file} should be on Desktop`).toBeVisible({
        timeout: 15000,
      });
    }
  });

  test('seeded markdown file opens in Notepad', async ({ page }) => {
    await closeWelcomeApp(page);

    const mdIcon = page.locator('[aria-label*="NotesAppWelcome.md"]').first();
    await expect(mdIcon).toBeVisible({ timeout: 10000 });
    await mdIcon.dblclick({ force: true });

    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 10000 });
  });

  test('seeded PDF file opens in PDF viewer', async ({ page }) => {
    await closeWelcomeApp(page);

    const pdfIcon = page.locator('[aria-label*="CV_2026_English.pdf"]').first();
    await expect(pdfIcon).toBeVisible({ timeout: 10000 });
    await pdfIcon.dblclick({ force: true });

    const pdfWindow = page.locator('[data-testid="window-pdf"]').first();
    await expect(pdfWindow).toBeVisible({ timeout: 10000 });
  });

  test('seeded image file opens in ImageViewer', async ({ page }) => {
    await closeWelcomeApp(page);

    const imageIcon = page.locator('[aria-label*="wallpaper.jpg"]').first();
    await expect(imageIcon).toBeVisible({ timeout: 10000 });
    await imageIcon.dblclick({ force: true });

    const imageWindow = page.locator('[data-testid="window-image-viewer"]');
    await expect(imageWindow).toBeVisible({ timeout: 10000 });
  });
});
