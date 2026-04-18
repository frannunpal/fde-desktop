import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
export { closeDefaultWelcomeWindow as closeWelcomeApp } from '../../src/Shared/Testing/Utils/windowHelpers';
import { waitForFileSystem } from './fs-helpers';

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
  // Wait for the filesystem to be fully initialised before any interaction.
  // Without this, FilesApp can open before fsNodes are populated.
  await waitForFileSystem(page).catch(() => {});
  await closeAllWelcomeWindows(page);
  await page.waitForTimeout(300);
}

export async function openFilesApp(page: Page): Promise<void> {
  // If a Files window is already open (from a previous test in this worker), close it first
  // so we always start from a known root state.
  const existingWindow = page.locator('[data-testid="window-files"]');
  if (await existingWindow.isVisible({ timeout: 2000 }).catch(() => false)) {
    await existingWindow
      .locator('button[aria-label="Close"]')
      .click({ force: true, timeout: 2000 })
      .catch(() => {});
    await page.waitForTimeout(200);
  }

  const filesIcon = page.locator('[aria-label="Files"]');
  await expect(filesIcon).toBeVisible({ timeout: 8000 });
  await filesIcon.dblclick();
  await page.waitForSelector('[data-testid="window-files"]', { timeout: 10000 });
  await page.waitForTimeout(400);
}

async function waitForBreadcrumbNavigation(page: Page, folderName: string): Promise<void> {
  await page
    .locator('[class*="breadcrumbBar"]')
    .getByText(folderName, { exact: true })
    .waitFor({ timeout: 5000 });
}

export async function navigateToFolderInSidebar(page: Page, folderName: string): Promise<void> {
  const sidebarNav = page.locator('nav[aria-label="Folder tree"]');
  await expect(sidebarNav).toBeVisible({ timeout: 8000 });

  // The sidebar reflects the live filesystem — wait for the specific folder button
  // to appear (it may take a moment after a reload for fsNodes to propagate to the UI).
  const folderBtn = sidebarNav.getByRole('button', { name: folderName }).first();
  await expect(folderBtn).toBeVisible({ timeout: 10000 });
  await folderBtn.scrollIntoViewIfNeeded();
  await folderBtn.click();

  await waitForBreadcrumbNavigation(page, folderName);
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
  await expect(filesWindow).toBeVisible({ timeout: 8000 });

  const folderOption = filesWindow.locator(
    `[role="option"][aria-label="Open folder ${folderName}"]`,
  );
  // Scroll the option into view in case the content list is long, then double-click.
  await expect(folderOption).toBeVisible({ timeout: 8000 });
  await folderOption.scrollIntoViewIfNeeded();
  await folderOption.dblclick();

  await waitForBreadcrumbNavigation(page, folderName);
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
  await expect(desktop).toBeVisible({ timeout: 5000 });

  // Desktop icons are placed in left-side columns. Right-side of the viewport
  // (x > 900) and lower half (y > 400) is virtually always empty.
  // We use absolute page.mouse coordinates to bypass any element-relative offset
  // issues that arise with desktop.click({ position }).
  // Candidate positions ordered from most to least likely to be empty.
  const candidates = [
    { x: 1050, y: 500 },
    { x: 950, y: 500 },
    { x: 1050, y: 400 },
    { x: 1150, y: 300 },
    { x: 850, y: 600 },
  ];

  const menu = page.locator('[role="menu"]');

  for (const pos of candidates) {
    await page.mouse.click(pos.x, pos.y, { button: 'right' });

    const appeared = await menu
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(() => true)
      .catch(() => false);

    if (!appeared) continue;

    // Verify this is the desktop menu (not an icon's context menu)
    const hasCreateFolder = await page
      .getByRole('menuitem', { name: /create folder/i })
      .isVisible({ timeout: 500 })
      .catch(() => false);

    if (hasCreateFolder) return;

    // Wrong menu — dismiss and try next position
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }

  throw new Error(
    'openContextMenuOnDesktop: could not open the desktop context menu after all retries',
  );
}
