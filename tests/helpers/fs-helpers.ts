import type { Page } from '@playwright/test';

export const SEEDED_FILES = {
  DESKTOP: [
    'CV_2026_English.pdf',
    'NotesAppWelcome.md',
    'wallpaper.jpg',
    'sample-image.png',
  ] as const,
  DOCUMENTS: ['architecture.md', 'folder-structure.md', 'hooks.md'] as const,
  IMAGES: ['wallpaper.jpg', 'wallpaper2.jpg', 'sample-image.png'] as const,
  GAMES: ['DOOM.jsdos'] as const,
} as const;

export async function waitForFileSystem(page: Page, timeout = 15000): Promise<void> {
  await page.waitForFunction(
    () => {
      const state = (window as unknown as { __DESKTOP_STATE__?: { isFsReady?: boolean } })
        .__DESKTOP_STATE__;
      return state?.isFsReady === true;
    },
    { timeout },
  );
}

export async function debugFileSystemState(page: Page): Promise<void> {
  const state = await page.evaluate(() => {
    const desktopState = (window as unknown as { __DESKTOP_STATE__?: unknown }).__DESKTOP_STATE__;
    return JSON.stringify(desktopState, null, 2);
  });
  console.log('[debugFileSystemState]', state);
}

export async function waitForDesktopIcon(
  page: Page,
  fileName: string,
  timeout = 15000,
): Promise<boolean> {
  try {
    const icon = page.locator(`[role="button"][aria-label="${fileName}"]`);
    await icon.waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    console.warn(
      `[waitForDesktopIcon] File "${fileName}" not found on Desktop within ${timeout}ms`,
    );
    return false;
  }
}

export async function waitForDesktopFiles(
  page: Page,
  expectedFiles: readonly string[] = SEEDED_FILES.DESKTOP,
  timeout = 15000,
): Promise<void> {
  await waitForFileSystem(page, timeout);

  const results = await Promise.all(
    expectedFiles.map(fileName => waitForDesktopIcon(page, fileName, timeout)),
  );

  const found = results.filter(Boolean).length;
  const total = expectedFiles.length;
  console.log(`[waitForDesktopFiles] Found ${found}/${total} files on Desktop`);

  if (found === 0) {
    console.warn('[waitForDesktopFiles] No files found. Check if filesystem was seeded correctly.');
  }
}

export async function waitForFilesAppFolders(
  page: Page,
  expectedFolders: readonly string[] = ['Desktop', 'Documents', 'Images', 'Games'],
  timeout = 15000,
): Promise<void> {
  await page.waitForFunction(
    folders => {
      const filesWindow = document.querySelector('[data-testid="window-files"]');
      if (!filesWindow) return false;

      for (const folder of folders) {
        const regex = new RegExp(folder, 'i');
        const elements = filesWindow.querySelectorAll('[role="option"]');
        let found = false;
        for (const el of elements) {
          const text = el.textContent || '';
          const ariaLabel = el.getAttribute('aria-label') || '';
          if (regex.test(text) || regex.test(ariaLabel)) {
            found = true;
            break;
          }
        }
        if (!found) return false;
      }
      return true;
    },
    expectedFolders as unknown as string[],
    { timeout },
  );
}
