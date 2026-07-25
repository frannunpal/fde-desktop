import type { Page } from '@playwright/test';

export const SEEDED_FILES = {
  DESKTOP: [
    'CV_2026_EN_v4.pdf',
    'NotesAppWelcome.md',
    'wallpaper.jpg',
    'sample-image.png',
  ] as const,
  DOCUMENTS: ['architecture.md', 'folder-structure.md', 'hooks.md'] as const,
  IMAGES: ['wallpaper.jpg', 'wallpaper2.jpg', 'sample-image.png'] as const,
  GAMES: ['DOOM.jsdos'] as const,
} as const;

export async function clearIndexedDB(page: Page): Promise<void> {
  await page.evaluate(() => {
    return new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase('fde-desktop-fs');
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        setTimeout(() => resolve(), 100);
      };
    });
  });
}

export async function waitForContextMenu(page: Page, timeout = 5000): Promise<void> {
  // Mantine renders a hidden <div role="menu"> permanently in the DOM.
  // We need to wait for a visible menu that actually has menuitems.
  // Use getComputedStyle to check visibility since Mantine menus use portals.
  await page.waitForFunction(
    () => {
      const menus = document.querySelectorAll('[role="menu"]');
      for (const menu of menus) {
        if (
          menu.querySelector('[role="menuitem"]') &&
          getComputedStyle(menu).display !== 'none' &&
          getComputedStyle(menu).visibility !== 'hidden'
        ) {
          return true;
        }
      }
      return false;
    },
    { timeout },
  );
  await page.waitForTimeout(100);
}

export async function waitForImageLoad(
  page: Page,
  imgLocator: import('@playwright/test').Locator,
  timeout = 5000,
): Promise<void> {
  await imgLocator.waitFor({ state: 'visible', timeout });
  await imgLocator.evaluate(
    el =>
      new Promise<void>(resolve => {
        if ((el as HTMLImageElement).complete) {
          resolve();
          return;
        }
        el.addEventListener('load', () => resolve(), { once: true });
      }),
  );
}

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

export async function waitForEditorContent(page: Page, timeout = 15000): Promise<void> {
  await page.waitForFunction(
    () => {
      const editor = document.querySelector('.ProseMirror');
      if (!editor) return false;
      const text = editor.textContent;
      return text && text.trim().length > 0;
    },
    { timeout },
  );
}

export async function waitForBlobUrlImage(
  page: Page,
  windowTestId: string,
  timeout = 10000,
): Promise<void> {
  await page.waitForFunction(
    testId => {
      const win = document.querySelector(`[data-testid="${testId}"]`);
      if (!win) return false;
      const img = win.querySelector('img');
      if (!img) return false;
      const src = img.getAttribute('src') || '';
      return src.startsWith('blob:') || src.startsWith('http');
    },
    windowTestId,
    { timeout },
  );
}

export async function waitForDosBundle(page: Page, timeout = 15000): Promise<void> {
  await page.waitForFunction(
    () => {
      const bundleEl = document.querySelector('[class*="bundleName"]');
      return bundleEl && bundleEl.textContent && bundleEl.textContent.trim().length > 0;
    },
    { timeout },
  );
}
