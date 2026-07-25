import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
export { closeDefaultWelcomeWindow as closeWelcomeApp } from '@/Shared/Testing/Utils';
import { waitForFileSystem } from './fs-helpers';

// DEFAULT_USER id used by the app in single-user mode (multiUserEnvironment: false)
const DEFAULT_USER_ID = 'default-user';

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
  await expect(sidebarNav).toBeVisible({ timeout: 10000 });

  // Retry finding and clicking the folder in sidebar — framer-motion may detach elements
  let folderClicked = false;
  for (let i = 0; i < 15; i++) {
    const folderBtn = sidebarNav.getByRole('button', { name: folderName, exact: true }).first();
    if ((await folderBtn.count()) > 0) {
      await folderBtn.click({ force: true }).catch(() => {});
      folderClicked = true;
      break;
    }
    await page.waitForTimeout(500);
  }
  if (!folderClicked) {
    throw new Error(`navigateToFolderInSidebar: folder "${folderName}" not found in sidebar`);
  }

  // Wait for breadcrumb to show the folder name
  await page
    .locator('[class*="breadcrumbBar"]')
    .getByText(folderName, { exact: true })
    .waitFor({ timeout: 5000 })
    .catch(() => {});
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
  // Wait for the option to be attached, then force-click to avoid framer-motion detach
  let folderFound = false;
  for (let i = 0; i < 15; i++) {
    if ((await folderOption.count()) > 0) {
      await folderOption.click({ force: true }).catch(() => {});
      await folderOption.dblclick({ force: true }).catch(() => {});
      folderFound = true;
      break;
    }
    await page.waitForTimeout(500);
  }
  if (!folderFound) {
    throw new Error(`doubleClickFolderInContent: folder "${folderName}" not found in content`);
  }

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
  // Brief pause to let window close animations finish
  await page.waitForTimeout(200);

  const desktop = page.locator('[data-testid="desktop-area"]');
  await expect(desktop).toBeVisible({ timeout: 5000 });

  // Get the desktop bounding box for absolute coordinates
  const box = await desktop.boundingBox();
  if (!box) throw new Error('openContextMenuOnDesktop: desktop-area has no bounding box');

  // Use page.mouse.click with absolute coordinates — most reliable approach
  // Click in areas far from desktop icons (which are in left columns)
  const menu = page.locator('[role="menu"]');
  const candidates = [
    { x: box.x + box.width - 50, y: box.y + box.height - 50 },
    { x: box.x + box.width - 50, y: box.y + 50 },
    { x: box.x + box.width * 0.5, y: box.y + box.height - 50 },
    { x: box.x + box.width - 100, y: box.y + box.height * 0.5 },
    { x: box.x + 50, y: box.y + box.height - 50 },
  ];

  for (const pos of candidates) {
    await page.mouse.move(pos.x, pos.y);
    await page.mouse.click(pos.x, pos.y, { button: 'right' });

    const appeared = await menu
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(() => true)
      .catch(() => false);
    if (!appeared) continue;

    const hasCreateFolder = await page
      .getByRole('menuitem', { name: /create folder/i })
      .isVisible({ timeout: 500 })
      .catch(() => false);
    if (hasCreateFolder) return;

    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  }

  throw new Error(
    'openContextMenuOnDesktop: could not open the desktop context menu after all retries',
  );
}
