import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
export { closeDefaultWelcomeWindow as closeWelcomeApp } from '../../src/Shared/Testing/Utils/windowHelpers';

export async function createFileViaAPI(page: Page, name: string, content = ''): Promise<boolean> {
  const response = await page.request.post('http://localhost:5173/api/fs', {
    headers: { 'Content-Type': 'application/json' },
    data: { path: `/Desktop/${name}`, content },
  });
  return response.ok();
}

export async function createFolderViaAPI(page: Page, name: string): Promise<boolean> {
  const response = await page.request.put('http://localhost:5173/api/fs', {
    headers: { 'Content-Type': 'application/json' },
    data: { path: `/Desktop/${name}` },
  });
  return response.ok();
}

/**
 * Close all welcome windows that might be blocking interactions
 */
async function closeAllWelcomeWindows(page: Page): Promise<void> {
  const welcomeWindows = page.locator('[data-testid="window-welcome"]');
  const count = await welcomeWindows.count();
  for (let i = count - 1; i >= 0; i--) {
    await welcomeWindows
      .nth(i)
      .locator('button[aria-label="Close"]')
      .click({ force: true, timeout: 2000 })
      .catch(() => {});
    await page.waitForTimeout(100);
  }
}

export async function reloadAndWait(page: Page): Promise<void> {
  await page.reload();
  await page.waitForLoadState('networkidle');
  await closeAllWelcomeWindows(page);
  await page.waitForTimeout(500);
}

export async function openFilesApp(page: Page): Promise<void> {
  const filesIcon = page.locator('[aria-label="Files"]');
  await filesIcon.dblclick();
  await page.waitForSelector('[data-testid="window-files"]', { timeout: 10000 });
  await page.waitForTimeout(500);
}

export async function navigateToFolderInSidebar(page: Page, folderName: string): Promise<void> {
  const sidebarNav = page.locator('nav[aria-label="Folder tree"]');
  await expect(sidebarNav).toBeVisible({ timeout: 5000 });
  const folderBtn = sidebarNav.getByRole('button', { name: folderName }).first();
  await expect(folderBtn).toBeVisible({ timeout: 5000 });
  await folderBtn.click();
  await page.waitForTimeout(800);
}

export async function verifyBreadcrumbContains(page: Page, name: string): Promise<void> {
  const breadcrumbBar = page.locator('[class*="breadcrumbBar"]');
  await expect(breadcrumbBar).toBeVisible({ timeout: 5000 });
  await expect(breadcrumbBar.getByText(name, { exact: true })).toBeVisible({ timeout: 5000 });
}

export async function verifyBreadcrumbExact(page: Page, expectedCrumbs: string[]): Promise<void> {
  const breadcrumbBar = page.locator('[class*="breadcrumbBar"]');
  await expect(breadcrumbBar).toBeVisible({ timeout: 5000 });

  for (const crumb of expectedCrumbs) {
    await expect(breadcrumbBar.getByText(crumb, { exact: true })).toBeVisible({ timeout: 5000 });
  }
}

export async function doubleClickFolderInContent(page: Page, folderName: string): Promise<void> {
  const filesWindow = page.locator('[data-testid="window-files"]');
  const folderOption = filesWindow.locator(
    `[role="option"][aria-label="Open folder ${folderName}"]`,
  );
  await expect(folderOption).toBeVisible({ timeout: 5000 });
  await folderOption.dblclick();
  await page.waitForTimeout(800);
}

export async function waitForDesktopIcon(page: Page, name: string): Promise<boolean> {
  for (let i = 0; i < 15; i++) {
    const icon = page.locator(`[role="button"][aria-label="${name}"]`);
    if (await icon.isVisible().catch(() => false)) return true;
    await page.waitForTimeout(500);
  }
  return false;
}

export async function waitForFileInFilesApp(page: Page, fileName: string): Promise<boolean> {
  for (let i = 0; i < 15; i++) {
    const fileOption = page.locator(`[role="option"][aria-label*="${fileName}"]`);
    if (await fileOption.isVisible().catch(() => false)) return true;
    await page.waitForTimeout(500);
  }
  return false;
}

export async function openContextMenuOnDesktopItem(page: Page, itemName: string): Promise<void> {
  await closeAllWelcomeWindows(page);
  const icon = page.locator(`[role="button"][aria-label="${itemName}"]`);
  await expect(icon).toBeVisible({ timeout: 10000 });
  await icon.click({ button: 'right', force: true });
  await page.waitForSelector('[role="menu"]', { timeout: 5000 });
}

export async function clickContextMenuOption(page: Page, optionName: RegExp): Promise<void> {
  const option = page.getByRole('menuitem', { name: optionName }).first();
  await expect(option).toBeVisible({ timeout: 5000 });
  await option.click({ force: true });
  await page.waitForTimeout(500);
}

export async function rightClickOnFilesContentAndPaste(page: Page): Promise<void> {
  const filesContent = page.locator('[data-testid="window-files"] main');
  await expect(filesContent).toBeVisible({ timeout: 5000 });
  await filesContent.click({ button: 'right', position: { x: 50, y: 50 } });
  await page.waitForTimeout(500);
  const pasteOption = page.getByRole('menuitem', { name: /paste/i }).first();
  await expect(pasteOption).toBeVisible({ timeout: 5000 });
  await pasteOption.click({ force: true });
  await page.waitForTimeout(1000);
}

export async function openContextMenuOnDesktop(page: Page): Promise<void> {
  await closeAllWelcomeWindows(page);
  const desktop = page.locator('[data-testid="desktop-area"]');
  await desktop.click({ button: 'right', position: { x: 100, y: 100 } });
  await page.waitForSelector('[role="menu"]', { timeout: 5000 });
}
