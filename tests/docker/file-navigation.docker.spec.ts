import { test, expect } from '@playwright/test';
import {
  createFileViaAPI,
  createFolderViaAPI,
  reloadAndWait,
  openFilesApp,
  navigateToFolderInSidebar,
  verifyBreadcrumbContains,
  verifyBreadcrumbExact,
  doubleClickFolderInContent,
} from '../helpers/docker-helpers';

test.describe.configure({ mode: 'serial' });

async function reloadAndOpenFilesApp(page: import('@playwright/test').Page) {
  await reloadAndWait(page);
  await openFilesApp(page);
}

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

    const breadcrumbNav = page
      .locator('[class*="breadcrumbBar"]')
      .getByText('nav-folder', { exact: true });
    await expect(breadcrumbNav).toBeVisible({ timeout: 5000 });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // CONTENT NAVIGATION TESTS
  // ═══════════════════════════════════════════════════════════════════════

  test('double-click folder in content opens it', async ({ page }) => {
    const folderCreated = await createFolderViaAPI(page, 'nav-folder');
    expect(folderCreated).toBe(true);
    const fileCreated = await createFileViaAPI(page, 'nav-folder/inner-file.txt', 'inner content');
    expect(fileCreated).toBe(true);

    await reloadAndOpenFilesApp(page);

    // Wait for Files to be fully rendered and content area ready
    await page.waitForTimeout(500);

    // First double-click opens the folder in content view
    await doubleClickFolderInContent(page, 'Desktop');

    // Wait a bit for the content area to refresh
    await page.waitForTimeout(500);

    await doubleClickFolderInContent(page, 'nav-folder');

    const fileOption = page.locator('[role="option"][aria-label*="inner-file.txt"]');
    await expect(fileOption).toBeVisible({ timeout: 8000 });
  });

  test.skip('home breadcrumb returns to root', async ({ page }) => {
    await createFolderViaAPI(page, 'nav-folder');

    await reloadAndOpenFilesApp(page);

    await navigateToFolderInSidebar(page, 'nav-folder');
    await verifyBreadcrumbExact(page, ['Home', 'nav-folder']);
  });
});
