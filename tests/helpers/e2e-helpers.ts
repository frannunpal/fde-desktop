import type { Page } from '@playwright/test';
import {
  waitForFileSystem,
  waitForDesktopFiles,
  waitForFilesAppFolders,
  debugFileSystemState,
} from './fs-helpers';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

export {
  waitForFileSystem,
  waitForDesktopFiles,
  waitForFilesAppFolders,
  debugFileSystemState,
  SEEDED_FILES,
} from './fs-helpers';
export { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

export async function setupE2eTest(
  page: Page,
  options?: { waitForFiles?: boolean },
): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await waitForFileSystem(page);
  await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });
  await closeDefaultWelcomeWindow(page);

  if (options?.waitForFiles) {
    await waitForDesktopFiles(page);
  }
}
