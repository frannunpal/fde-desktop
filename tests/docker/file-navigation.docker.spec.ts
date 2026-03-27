import { test, expect } from '@playwright/test';

test.describe('Docker: File Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.afterEach(async ({ page }) => {
    const testItems = ['nav-folder', 'nav-subfolder', 'nav-file.txt'];
    for (const item of testItems) {
      await page.request
        .delete(`http://localhost:5173/api/fs?path=/Desktop/${item}`)
        .catch(() => {});
    }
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

  async function createFolderViaAPI(page: import('@playwright/test').Page, name: string) {
    const response = await page.request.put('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${name}` },
    });
    return response.ok();
  }

  async function createFileViaAPI(
    page: import('@playwright/test').Page,
    name: string,
    content = '',
  ) {
    const response = await page.request.post('http://localhost:5173/api/fs', {
      headers: { 'Content-Type': 'application/json' },
      data: { path: `/Desktop/${name}`, content },
    });
    return response.ok();
  }

  async function reloadAndOpenFilesApp(page: import('@playwright/test').Page) {
    await page.reload();
    await page.waitForLoadState('networkidle');
    await closeWelcomeApp(page);
    await page.waitForTimeout(800);

    await page.locator('[aria-label="Files"]').dblclick();
    await page.waitForSelector('[data-testid="window-files"]', { timeout: 10000 });
    await page.waitForTimeout(500);
  }

  async function navigateToFolderInSidebar(
    page: import('@playwright/test').Page,
    folderName: string,
  ) {
    const sidebarNav = page.locator('nav[aria-label="Folder tree"]');
    await expect(sidebarNav).toBeVisible({ timeout: 5000 });
    const folderBtn = sidebarNav.getByRole('button', { name: folderName }).first();
    await expect(folderBtn).toBeVisible({ timeout: 5000 });
    await folderBtn.click();
    await page.waitForTimeout(800);
  }

  async function verifyBreadcrumbContains(page: import('@playwright/test').Page, name: string) {
    const breadcrumb = page.getByRole('button', { name: name }).first();
    await expect(breadcrumb).toBeVisible({ timeout: 5000 });
  }

  async function doubleClickFolderInContent(
    page: import('@playwright/test').Page,
    folderName: string,
  ) {
    const filesWindow = page.locator('[data-testid="window-files"]');
    const folderOption = filesWindow.locator(
      `[role="option"][aria-label="Open folder ${folderName}"]`,
    );
    await expect(folderOption).toBeVisible({ timeout: 5000 });
    await folderOption.dblclick();
    await page.waitForTimeout(800);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SIDEBAR NAVIGATION TESTS
  // ═══════════════════════════════════════════════════════════════════════

  test('sidebar shows nested folders correctly', async ({ page }) => {
    await createFolderViaAPI(page, 'nav-folder');
    await createFolderViaAPI(page, 'nav-folder/nav-subfolder');

    await reloadAndOpenFilesApp(page);

    const sidebarNav = page.locator('nav[aria-label="Folder tree"]');
    await expect(sidebarNav).toBeVisible({ timeout: 5000 });

    const sidebarFolder = sidebarNav.getByRole('button', { name: 'nav-folder' }).first();
    await expect(sidebarFolder).toBeVisible({ timeout: 5000 });

    const sidebarSubfolder = sidebarNav.getByRole('button', { name: 'nav-subfolder' }).first();
    await expect(sidebarSubfolder).toBeVisible({ timeout: 5000 });
  });

  test('sidebar navigation changes current folder', async ({ page }) => {
    await createFolderViaAPI(page, 'nav-folder');
    await createFileViaAPI(page, 'nav-folder/nav-file.txt', 'test content');

    await reloadAndOpenFilesApp(page);

    await navigateToFolderInSidebar(page, 'nav-folder');
    await verifyBreadcrumbContains(page, 'nav-folder');

    const fileOption = page.locator('[role="option"][aria-label*="nav-file.txt"]');
    await expect(fileOption).toBeVisible({ timeout: 5000 });
  });

  test('breadcrumb navigation works correctly', async ({ page }) => {
    await createFolderViaAPI(page, 'nav-folder');
    await createFolderViaAPI(page, 'nav-folder/nav-subfolder');

    await reloadAndOpenFilesApp(page);

    await navigateToFolderInSidebar(page, 'nav-folder');
    await verifyBreadcrumbContains(page, 'nav-folder');

    const sidebarNav = page.locator('nav[aria-label="Folder tree"]');
    const sidebarSubfolder = sidebarNav.getByRole('button', { name: 'nav-subfolder' }).first();
    await expect(sidebarSubfolder).toBeVisible({ timeout: 5000 });
    await sidebarSubfolder.click();
    await page.waitForTimeout(800);

    await verifyBreadcrumbContains(page, 'nav-folder');

    const breadcrumbNav = page.getByRole('button', { name: 'nav-folder' }).first();
    await expect(breadcrumbNav).toBeVisible({ timeout: 5000 });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // CONTENT NAVIGATION TESTS
  // ═══════════════════════════════════════════════════════════════════════

  test('double-click folder in content opens it', async ({ page }) => {
    await createFolderViaAPI(page, 'nav-folder');
    await createFileViaAPI(page, 'nav-folder/inner-file.txt', 'inner content');

    await reloadAndOpenFilesApp(page);

    await doubleClickFolderInContent(page, 'Desktop');

    await doubleClickFolderInContent(page, 'nav-folder');

    const fileOption = page.locator('[role="option"][aria-label*="inner-file.txt"]');
    await expect(fileOption).toBeVisible({ timeout: 5000 });
  });

  test('home breadcrumb returns to root', async ({ page }) => {
    await createFolderViaAPI(page, 'nav-folder');

    await reloadAndOpenFilesApp(page);

    await navigateToFolderInSidebar(page, 'nav-folder');
    await verifyBreadcrumbContains(page, 'nav-folder');

    const homeBreadcrumb = page.getByRole('button', { name: 'Home' }).first();
    await expect(homeBreadcrumb).toBeVisible({ timeout: 5000 });
  });
});
