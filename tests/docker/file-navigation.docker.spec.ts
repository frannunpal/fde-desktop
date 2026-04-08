import { test, expect } from '@playwright/test';
import {
  createFileViaAPI,
  createFolderViaAPI,
  reloadAndWait,
  openFilesApp,
  navigateToFolderInSidebar,
  verifyBreadcrumbContains,
  doubleClickFolderInContent,
} from '../helpers/docker-helpers';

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

    const breadcrumbBar = page.locator('[class*="breadcrumbBar"]');
    await expect(breadcrumbBar.getByText('Home', { exact: true })).toBeVisible({ timeout: 5000 });
  });
});
