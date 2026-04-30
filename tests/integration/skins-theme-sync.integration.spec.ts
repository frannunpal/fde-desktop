import { test, expect, type Page } from '@playwright/test';
import { closeDefaultWelcomeWindow, openAppFromLauncher } from '@/Shared/Testing/Utils';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function gotoCleanDesktop(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('[data-testid="desktop-area"]', { timeout: 10000 });
  await closeDefaultWelcomeWindow(page);
}

async function openSkinsSettings(page: Page): Promise<void> {
  await openAppFromLauncher(page, 'settings');
  await page.waitForSelector('[data-testid="window-settings"]', { timeout: 5000 });
  await page.locator('[data-testid="window-settings"]').getByText('Skins').first().click();
  await page.waitForTimeout(300);
}

async function selectSkinCard(page: Page, skinId: string): Promise<void> {
  await page.locator(`[data-testid="skin-card-${skinId}"]`).click();
  await page.waitForTimeout(200);
}

async function selectWindowControlStyle(page: Page, label: string): Promise<void> {
  // SegmentedControl renders options as labeled inputs — click by visible text
  await page.locator('[data-testid="window-settings"]').locator(`text="${label}"`).first().click();
  await page.waitForTimeout(300);
}

async function getThemeMode(page: Page): Promise<string> {
  return page.evaluate(
    () => document.documentElement.getAttribute('data-mantine-color-scheme') ?? '',
  );
}

async function getInlineVar(page: Page, varName: string): Promise<string> {
  return page.evaluate(v => document.documentElement.style.getPropertyValue(v).trim(), varName);
}

async function clickThemeToggle(page: Page): Promise<void> {
  const toggle = page
    .locator('[title="Switch to light mode"], [title="Switch to dark mode"]')
    .first();
  await toggle.click({ force: true });
  await page.waitForTimeout(300);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Skin + Theme mode synchronization', () => {
  test.beforeEach(async ({ page }) => {
    await gotoCleanDesktop(page);
  });

  test('selecting win93 control style in dark mode applies win93-dark CSS vars', async ({
    page,
  }) => {
    await openSkinsSettings(page);

    const initialMode = await getThemeMode(page);
    if (initialMode === 'light') {
      await clickThemeToggle(page);
    }
    expect(await getThemeMode(page)).toBe('dark');

    await selectWindowControlStyle(page, 'Win93');

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
    expect(await getInlineVar(page, '--mantine-radius-md')).toBe('0px');
    expect(await getThemeMode(page)).toBe('dark');
  });

  test('selecting win93 control style in light mode applies win93 CSS vars', async ({ page }) => {
    await openSkinsSettings(page);

    const initialMode = await getThemeMode(page);
    if (initialMode === 'dark') {
      await clickThemeToggle(page);
    }
    expect(await getThemeMode(page)).toBe('light');

    await selectWindowControlStyle(page, 'Win93');

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
    expect(await getInlineVar(page, '--mantine-radius-md')).toBe('0px');
    expect(await getThemeMode(page)).toBe('light');
  });

  test('selecting winxd control style in dark mode applies winxd-dark CSS vars', async ({
    page,
  }) => {
    await openSkinsSettings(page);

    const initialMode = await getThemeMode(page);
    if (initialMode === 'light') {
      await clickThemeToggle(page);
    }

    await selectWindowControlStyle(page, 'WinXD');

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#0a246a');
    expect(await getInlineVar(page, '--mantine-radius-md')).toBe('4px');
  });

  test('selecting classic control style clears retro CSS var overrides', async ({ page }) => {
    await openSkinsSettings(page);

    await selectWindowControlStyle(page, 'Win93');
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');

    await selectWindowControlStyle(page, 'Classic');

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('');
    expect(await getInlineVar(page, '--mantine-radius-md')).toBe('');
  });
});

test.describe('Theme toggle keeps skin in sync', () => {
  test.beforeEach(async ({ page }) => {
    await gotoCleanDesktop(page);
  });

  test('toggle from dark to light with win93 style → win93 light vars applied', async ({
    page,
  }) => {
    await openSkinsSettings(page);

    const initialMode = await getThemeMode(page);
    if (initialMode === 'light') {
      await clickThemeToggle(page);
    }

    await selectWindowControlStyle(page, 'Win93');
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
    expect(await getThemeMode(page)).toBe('dark');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await clickThemeToggle(page);

    expect(await getThemeMode(page)).toBe('light');
    // Win93 light also uses #000080 for --color-surface-subtle
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
  });

  test('toggle from light to dark with winxd style → winxd-dark vars applied', async ({ page }) => {
    await openSkinsSettings(page);

    if ((await getThemeMode(page)) === 'dark') {
      await clickThemeToggle(page);
    }

    await selectWindowControlStyle(page, 'WinXD');
    // WinXD light: #0058e1
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#0058e1');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await clickThemeToggle(page);

    expect(await getThemeMode(page)).toBe('dark');
    // WinXD dark: #0a246a
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#0a246a');
  });

  test('double toggle returns to original theme mode', async ({ page }) => {
    await openSkinsSettings(page);

    if ((await getThemeMode(page)) === 'light') {
      await clickThemeToggle(page);
    }
    await selectWindowControlStyle(page, 'Win93');
    expect(await getThemeMode(page)).toBe('dark');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await clickThemeToggle(page);
    await clickThemeToggle(page);

    expect(await getThemeMode(page)).toBe('dark');
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
  });

  test('taskbar toggle works after skin change forces mode switch', async ({ page }) => {
    await openSkinsSettings(page);

    if ((await getThemeMode(page)) === 'dark') {
      await clickThemeToggle(page);
    }

    await selectWindowControlStyle(page, 'Win93');
    expect(await getThemeMode(page)).toBe('light');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    await clickThemeToggle(page);
    expect(await getThemeMode(page)).toBe('dark');

    await clickThemeToggle(page);
    expect(await getThemeMode(page)).toBe('light');
  });
});

test.describe('--color-title-bar-text CSS var application', () => {
  test.beforeEach(async ({ page }) => {
    await gotoCleanDesktop(page);
  });

  test('win93 skin applies #ffffff title bar text via inline style', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'win93');

    expect(await getInlineVar(page, '--color-title-bar-text')).toBe('#ffffff');
  });

  test('win93-dark skin applies #ffffff title bar text', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'win93-dark');

    expect(await getInlineVar(page, '--color-title-bar-text')).toBe('#ffffff');
  });

  test('winxd skin applies #ffffff title bar text', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'winxd');

    expect(await getInlineVar(page, '--color-title-bar-text')).toBe('#ffffff');
  });

  test('dracula skin applies near-white title bar text', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'dracula');

    expect(await getInlineVar(page, '--color-title-bar-text')).toContain('255');
  });

  test('monokai-light skin applies near-black title bar text', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'monokai-light');

    const val = await getInlineVar(page, '--color-title-bar-text');
    expect(val.includes('0, 0, 0') || val === 'rgba(0, 0, 0, 0.85)').toBe(true);
  });

  test('switching from win93 to default clears --color-title-bar-text inline var', async ({
    page,
  }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'win93');
    expect(await getInlineVar(page, '--color-title-bar-text')).toBe('#ffffff');

    await selectSkinCard(page, 'default');
    expect(await getInlineVar(page, '--color-title-bar-text')).toBe('');
  });
});

test.describe('Skin CSS vars applied to DOM', () => {
  test.beforeEach(async ({ page }) => {
    await gotoCleanDesktop(page);
  });

  test('win93 skin sets --color-surface-subtle to #000080', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'win93');

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
  });

  test('winxd skin sets --color-surface-subtle to #0058e1', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'winxd');

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#0058e1');
  });

  test('win93 skin sets all mantine radii to 0px', async ({ page }) => {
    await openSkinsSettings(page);
    await selectSkinCard(page, 'win93');

    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      expect(await getInlineVar(page, `--mantine-radius-${size}`)).toBe('0px');
    }
  });

  test('switching skins removes previous skin CSS vars', async ({ page }) => {
    await openSkinsSettings(page);

    await selectSkinCard(page, 'win93');
    expect(await getInlineVar(page, '--mantine-radius-md')).toBe('0px');

    await selectSkinCard(page, 'nord');
    // Nord has no radius override — the inline var should be cleared (empty or the default)
    const radiusAfterSwitch = await getInlineVar(page, '--mantine-radius-md');
    expect(radiusAfterSwitch).not.toBe('0px');
  });
});

test.describe('Skin + window control style independence', () => {
  test.beforeEach(async ({ page }) => {
    await gotoCleanDesktop(page);
  });

  test('changing color skin does not change window control buttons', async ({ page }) => {
    await openSkinsSettings(page);

    await selectWindowControlStyle(page, 'Traffic Lights');
    // macOS traffic light close button has red background
    const settingsWindow = page.locator('[data-testid="window-settings"]');
    // macOS close button has the red traffic light background (rgb(255, 95, 87) = #ff5f57)
    const closeBtnStyle = await settingsWindow
      .locator('[aria-label="Close"]')
      .first()
      .getAttribute('style');
    expect(closeBtnStyle).toMatch(/background-color:\s*rgb\(255,\s*95,\s*87\)|#ff5f57/);

    await selectSkinCard(page, 'dracula');

    // Control buttons remain macOS traffic lights
    const closeBtnStyleAfter = await settingsWindow
      .locator('[aria-label="Close"]')
      .first()
      .getAttribute('style');
    expect(closeBtnStyleAfter).toMatch(/background-color:\s*rgb\(255,\s*95,\s*87\)|#ff5f57/);
  });

  test('switching to Win93 control style applies Win93 skin CSS vars', async ({ page }) => {
    await openSkinsSettings(page);

    await selectSkinCard(page, 'nord');
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('');

    await selectWindowControlStyle(page, 'Win93');

    // Win93 canonical skin is applied
    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
  });
});

test.describe('Settings persistence across reload', () => {
  test.beforeEach(async ({ page }) => {
    await gotoCleanDesktop(page);
  });

  test('win93 skin CSS vars applied on startup when stored in localStorage', async ({ page }) => {
    await page.evaluate(() => {
      const state = {
        state: {
          activeSkinId: 'win93',
          windowControlStyle: 'win93',
          wallpaper: null,
          wallpaperModule: 'gradient',
          theme: { mode: 'light' },
          font: 'system-ui',
          fontSize: 14,
        },
        version: 0,
      };
      localStorage.setItem('fde-desktop:settings', JSON.stringify(state));
    });

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="desktop-area"]', { timeout: 10000 });

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#000080');
    expect(await getInlineVar(page, '--mantine-radius-md')).toBe('0px');
  });

  test('winxd skin CSS vars applied on startup when stored in localStorage', async ({ page }) => {
    await page.evaluate(() => {
      const state = {
        state: {
          activeSkinId: 'winxd',
          windowControlStyle: 'winxd',
          wallpaper: null,
          wallpaperModule: 'gradient',
          theme: { mode: 'light' },
          font: 'system-ui',
          fontSize: 14,
        },
        version: 0,
      };
      localStorage.setItem('fde-desktop:settings', JSON.stringify(state));
    });

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[data-testid="desktop-area"]', { timeout: 10000 });
    await closeDefaultWelcomeWindow(page);

    expect(await getInlineVar(page, '--color-surface-subtle')).toBe('#0058e1');
  });
});
