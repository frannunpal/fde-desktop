import { test, expect, type Page } from '@playwright/test';
import { closeDefaultWelcomeWindow, openAppFromLauncher } from '@/Shared/Testing/Utils';
import { clearBrowserCache } from '../../helpers/e2e-helpers';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const stabilizePage = async (page: Page) => {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
      }
      [class*="clock"], [aria-label*="clock"], [aria-label*="Clock"] {
        visibility: hidden !important;
      }
    `,
  });
};

/**
 * Load the desktop with a specific skin pre-applied via localStorage.
 * Uses wallpaperModule 'none' to avoid animated gradient backgrounds in snapshots.
 */
async function setupWithSkin(
  page: Page,
  skinId: string,
  mode: 'light' | 'dark',
  windowControlStyle = 'classic',
): Promise<void> {
  await clearBrowserCache(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(
    ([id, m, wcs]) => {
      const state = {
        state: {
          activeSkinId: id === 'default' ? null : id,
          windowControlStyle: wcs,
          wallpaper: null,
          wallpaperModule: 'none',
          theme: { mode: m },
          font: 'system-ui',
          fontSize: 14,
        },
        version: 0,
      };
      localStorage.setItem('fde-desktop:settings', JSON.stringify(state));
    },
    [skinId, mode, windowControlStyle] as [string, string, string],
  );
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('[data-testid="desktop-area"]', { timeout: 10000 });
  await closeDefaultWelcomeWindow(page);
  await stabilizePage(page);
}

async function openFilesWindowAndGetTitleBar(page: Page) {
  await openAppFromLauncher(page, 'files');
  const filesWindow = page.locator('[data-testid="window-files"]');
  await expect(filesWindow).toBeVisible({ timeout: 5000 });
  await page.waitForTimeout(300);
  return filesWindow;
}

// ---------------------------------------------------------------------------
// Visual snapshots — window title bar per skin
// ---------------------------------------------------------------------------

test.describe('Retro skins — window title bar visual', () => {
  test('win93 skin — title bar snapshot', async ({ page }) => {
    await setupWithSkin(page, 'win93', 'light');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('titlebar-win93.png', { maxDiffPixelRatio: 0.1 });
  });

  test('win93-dark skin — title bar snapshot', async ({ page }) => {
    await setupWithSkin(page, 'win93-dark', 'dark');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('titlebar-win93-dark.png', { maxDiffPixelRatio: 0.1 });
  });

  test('winxd skin — title bar snapshot', async ({ page }) => {
    await setupWithSkin(page, 'winxd', 'light');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('titlebar-winxd.png', { maxDiffPixelRatio: 0.1 });
  });

  test('winxd-dark skin — title bar snapshot', async ({ page }) => {
    await setupWithSkin(page, 'winxd-dark', 'dark');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('titlebar-winxd-dark.png', { maxDiffPixelRatio: 0.1 });
  });
});

// ---------------------------------------------------------------------------
// Visual snapshots — window controls per style
// ---------------------------------------------------------------------------

test.describe('Window control styles — visual snapshots', () => {
  test('Win93 window controls in files window', async ({ page }) => {
    await setupWithSkin(page, 'win93', 'light', 'win93');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('window-controls-win93.png', {
      maxDiffPixelRatio: 0.1,
    });
  });

  test('WinXD window controls in files window', async ({ page }) => {
    await setupWithSkin(page, 'winxd', 'light', 'winxd');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('window-controls-winxd.png', {
      maxDiffPixelRatio: 0.1,
    });
  });

  test('macOS traffic lights in files window', async ({ page }) => {
    await setupWithSkin(page, 'default', 'light', 'macos');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('window-controls-macos.png', {
      maxDiffPixelRatio: 0.1,
    });
  });

  test('Classic controls in files window', async ({ page }) => {
    await setupWithSkin(page, 'default', 'light', 'classic');

    const filesWindow = await openFilesWindowAndGetTitleBar(page);
    const titleBar = filesWindow.locator('.titleBar, [class*="titleBar"]').first();
    await expect(titleBar).toHaveScreenshot('window-controls-classic.png', {
      maxDiffPixelRatio: 0.1,
    });
  });
});

// ---------------------------------------------------------------------------
// Visual snapshots — full skin desktop screenshots
// ---------------------------------------------------------------------------

test.describe('Full desktop — retro skin snapshots', () => {
  test('win93 full desktop snapshot', async ({ page }) => {
    await setupWithSkin(page, 'win93', 'light', 'win93');
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('desktop-win93.png', { maxDiffPixelRatio: 0.4 });
  });

  test('winxd full desktop snapshot', async ({ page }) => {
    await setupWithSkin(page, 'winxd', 'light', 'winxd');
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('desktop-winxd.png', { maxDiffPixelRatio: 0.4 });
  });

  test('win93-dark full desktop snapshot', async ({ page }) => {
    await setupWithSkin(page, 'win93-dark', 'dark', 'win93');
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('desktop-win93-dark.png', { maxDiffPixelRatio: 0.4 });
  });

  test('winxd-dark full desktop snapshot', async ({ page }) => {
    await setupWithSkin(page, 'winxd-dark', 'dark', 'winxd');
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('desktop-winxd-dark.png', { maxDiffPixelRatio: 0.4 });
  });
});

// ---------------------------------------------------------------------------
// Title bar text contrast — computed color checks (non-snapshot)
// ---------------------------------------------------------------------------

test.describe('Title bar text contrast verification', () => {
  const DARK_BG_SKINS: Array<[string, 'dark' | 'light']> = [
    ['win93', 'light'],
    ['win93-dark', 'dark'],
    ['winxd', 'light'],
    ['winxd-dark', 'dark'],
    ['dracula', 'dark'],
    ['nord', 'dark'],
  ];

  const LIGHT_BG_SKINS: Array<[string, 'light']> = [
    ['monokai-light', 'light'],
    ['solarized-light', 'light'],
    ['breeze-light', 'light'],
  ];

  for (const [skinId, mode] of DARK_BG_SKINS) {
    test(`${skinId} — title bar text is light (visible on dark bg)`, async ({ page }) => {
      await setupWithSkin(page, skinId, mode);

      const filesWindow = await openFilesWindowAndGetTitleBar(page);
      // Target the text node inside the title bar, not the bar container itself
      const titleEl = filesWindow.locator('[class*="title"]:not([class*="titleBar"])').first();
      await expect(titleEl).toBeVisible();

      const color = await titleEl.evaluate(el => window.getComputedStyle(el).color);

      const match = color.match(/\d+/g);
      if (match && match.length >= 3) {
        const [r, g, b] = match.map(Number);
        const luminance = (r + g + b) / 3;
        expect(luminance).toBeGreaterThan(100);
      }
    });
  }

  for (const [skinId, mode] of LIGHT_BG_SKINS) {
    test(`${skinId} — title bar text is dark (visible on light bg)`, async ({ page }) => {
      await setupWithSkin(page, skinId, mode);

      const filesWindow = await openFilesWindowAndGetTitleBar(page);
      // Target the text node inside the title bar, not the bar container itself
      const titleEl = filesWindow.locator('[class*="title"]:not([class*="titleBar"])').first();
      await expect(titleEl).toBeVisible();

      const color = await titleEl.evaluate(el => window.getComputedStyle(el).color);

      const match = color.match(/\d+/g);
      if (match && match.length >= 3) {
        const [r, g, b] = match.map(Number);
        const luminance = (r + g + b) / 3;
        expect(luminance).toBeLessThan(155);
      }
    });
  }
});
