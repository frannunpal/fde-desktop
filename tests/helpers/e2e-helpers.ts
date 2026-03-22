import type { Page } from '@playwright/test';
import {
  waitForFileSystem,
  waitForDesktopFiles,
  waitForFilesAppFolders,
  debugFileSystemState,
  clearIndexedDB,
  waitForContextMenu,
  waitForImageLoad,
  waitForEditorContent,
  waitForBlobUrlImage,
  waitForDosBundle,
} from './fs-helpers';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

export {
  waitForFileSystem,
  waitForDesktopFiles,
  waitForFilesAppFolders,
  debugFileSystemState,
  SEEDED_FILES,
  waitForContextMenu,
  waitForImageLoad,
  waitForEditorContent,
  waitForBlobUrlImage,
  waitForDosBundle,
} from './fs-helpers';
export { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

export async function waitForClipboardContent(page: Page, timeout = 5000): Promise<void> {
  await page.waitForFunction(
    () => {
      const state = (
        window as unknown as { __DESKTOP_STATE__?: { clipboard?: { content: unknown[] } } }
      ).__DESKTOP_STATE__;
      return state?.clipboard?.content && state.clipboard.content.length > 0;
    },
    { timeout },
  );
}

export async function waitForClipboardEmpty(page: Page, timeout = 5000): Promise<void> {
  await page.waitForFunction(
    () => {
      const state = (
        window as unknown as { __DESKTOP_STATE__?: { clipboard?: { content: unknown[] } } }
      ).__DESKTOP_STATE__;
      return state?.clipboard?.content?.length === 0;
    },
    { timeout },
  );
}

export async function setupE2eTest(
  page: Page,
  options?: { waitForFiles?: boolean },
): Promise<void> {
  // Navigate to the app first (required for IndexedDB access)
  await page.goto('/');

  // Clear IndexedDB to ensure fresh filesystem state
  await clearIndexedDB(page);

  // Reload to get clean state
  await page.reload();
  await page.waitForLoadState('networkidle');
  await waitForFileSystem(page);
  await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
  await closeDefaultWelcomeWindow(page);

  if (options?.waitForFiles) {
    await waitForDesktopFiles(page);
  }
}
