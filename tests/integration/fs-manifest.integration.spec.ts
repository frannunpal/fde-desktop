import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '@/Shared/Testing/Utils';
import { clearBrowserCache } from '../helpers/e2e-helpers';

const MANIFEST_URL = '/fs-manifest.json';

interface ManifestFile {
  name: string;
  folder: string;
  mimeType: string;
  url: string;
}

interface Manifest {
  sha: string;
  folders: string[];
  files: ManifestFile[];
}

test.describe('fs-manifest integration', () => {
  let manifest: Manifest;

  test.beforeAll(async ({ request }) => {
    const response = await request.get(MANIFEST_URL);
    expect(response.ok()).toBe(true);
    manifest = await response.json();
  });

  test.beforeEach(async ({ page }) => {
    // Clear browser cache to remove any __FDE_IN_DOCKER__ flag from previous sessions
    await clearBrowserCache(page);
  });

  test('manifest is accessible via HTTP', async ({ request }) => {
    const response = await request.get(MANIFEST_URL);
    expect(response.ok()).toBe(true);
    const data = await response.json();
    expect(data.folders).toBeInstanceOf(Array);
    expect(data.files).toBeInstanceOf(Array);
  });

  test('all manifest files are accessible via HTTP', async ({ request }) => {
    for (const file of manifest.files) {
      const response = await request.get(`/${file.url}`);
      expect(
        response.ok(),
        `File ${file.url} should be accessible (status ${response.status()})`,
      ).toBe(true);
    }
  });

  test('files return non-empty content', async ({ request }) => {
    for (const file of manifest.files) {
      const response = await request.get(`/${file.url}`);
      expect(response.ok()).toBe(true);
      const buffer = await response.body();
      expect(buffer.length, `${file.url} should have content`).toBeGreaterThan(0);
    }
  });

  test('desktop icons match manifest files', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await closeDefaultWelcomeWindow(page);

    const desktopFiles = manifest.files.filter(f => f.folder === 'Desktop');

    for (const file of desktopFiles) {
      const icon = page.locator(`[aria-label*="${file.name}"]`);
      await expect(icon, `Desktop should have icon for ${file.name}`).toBeVisible({
        timeout: 5000,
      });
    }
  });

  test('files app shows manifest folders', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await closeDefaultWelcomeWindow(page);

    const filesAppIcon = page.locator('[aria-label*="Files"], [aria-label*="files"]').first();
    await filesAppIcon.dblclick();

    await page.waitForSelector('[data-testid="window-files"], [data-windowid]', {
      timeout: 5000,
    });

    for (const folder of manifest.folders) {
      const folderElement = page.locator(`text="${folder}"`).first();
      await expect(folderElement, `Files app should show folder ${folder}`).toBeVisible({
        timeout: 5000,
      });
    }
  });

  test('files in folders match manifest', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await closeDefaultWelcomeWindow(page);

    const filesAppIcon = page.locator('[aria-label*="Files"], [aria-label*="files"]').first();
    await filesAppIcon.dblclick();

    await page.waitForSelector('[data-testid="window-files"], [data-windowid]', {
      timeout: 5000,
    });

    for (const folder of manifest.folders) {
      const folderFiles = manifest.files.filter(f => f.folder === folder);
      const folderElement = page.locator(`text="${folder}"`).first();
      await folderElement.dblclick({ force: true });
      await page.waitForTimeout(300);

      for (const file of folderFiles) {
        const fileElement = page.locator(`text="${file.name}"`).first();
        await expect(fileElement, `Folder ${folder} should show file ${file.name}`).toBeVisible({
          timeout: 3000,
        });
      }

      const backButton = page.locator('[aria-label*="back"], [aria-label*="Back"]').first();
      if (await backButton.isVisible().catch(() => false)) {
        await backButton.click({ force: true }).catch(() => {});
        await page.waitForTimeout(200);
      }
    }
  });
});
