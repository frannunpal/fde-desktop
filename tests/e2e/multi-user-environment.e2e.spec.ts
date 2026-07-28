import { test, expect, type Page } from '@playwright/test';

/**
 * E2E tests for multiUserEnvironment toggle behavior.
 *
 * These tests verify:
 * 1. Single-user mode (false): auto-login with DEFAULT_USER, no login screen
 * 2. Multi-user mode (true): shows login screen
 * 3. Toggle in Settings → Users works
 */

async function setMultiUserEnv(page: Page, enabled: boolean): Promise<void> {
  await page.addInitScript((env: boolean) => {
    const settings = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
    if (!settings.state) settings.state = {};
    settings.state.multiUserEnvironment = env;
    localStorage.setItem('fde-desktop:settings', JSON.stringify(settings));
    // Clear user accounts
    localStorage.removeItem('fde-desktop:user-accounts');
    localStorage.removeItem('fde-desktop:current-user-id');
  }, enabled);
}

test.describe('multiUserEnvironment — single-user mode (false)', () => {
  test.beforeEach(async ({ page }) => {
    await setMultiUserEnv(page, false);
  });

  test('auto-logins with DEFAULT_USER — no login screen', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should see the desktop, not the login screen
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });

  test('can open launcher without logging in', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });

    // Open launcher
    await page.keyboard.press('Control+Space');
    await expect(page.getByRole('menuitem', { name: 'Settings' })).toBeVisible({ timeout: 5000 });
  });

  test('reload keeps auto-login', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });

    await page.reload();
    await page.waitForLoadState('networkidle');

    // Should still be on desktop
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });
});

test.describe('multiUserEnvironment — multi-user mode (true)', () => {
  test.beforeEach(async ({ page }) => {
    await setMultiUserEnv(page, true);
  });

  test('shows login screen when no users exist', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('No hay usuarios todavía')).toBeVisible();
  });

  test('can register a new user and reach desktop', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByText('Crear primer usuario').click();
    await page.getByPlaceholder('Tu nombre').fill('MultiTest');
    await page.getByRole('button', { name: 'Crear usuario' }).click();

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });
  });

  test('auto-login works for multi-user account with autoLogin=true', async ({ page }) => {
    // Pre-populate a user with autoLogin
    await page.addInitScript(() => {
      const testUser = {
        id: 'usr_auto',
        name: 'AutoLoginUser',
        isAdmin: true,
        rememberSession: true,
        autoLogin: true,
        createdAt: Date.now(),
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [testUser] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_auto');
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should auto-login to desktop
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });
});

test.describe('multiUserEnvironment — toggle from Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // Set single-user mode but also create a real admin user
      const settings = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
      if (!settings.state) settings.state = {};
      settings.state.multiUserEnvironment = true;
      localStorage.setItem('fde-desktop:settings', JSON.stringify(settings));

      // Create a real admin user so Settings → Users section is visible
      const adminUser = {
        id: 'usr_admin',
        name: 'Admin',
        isAdmin: true,
        rememberSession: true,
        autoLogin: true,
        createdAt: Date.now(),
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [adminUser] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_admin');
    });
  });

  test('admin can see multi-user toggle in Settings → Users', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should be on desktop (auto-login with DEFAULT_USER)
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 10000 });

    // Open Settings from launcher
    await page.keyboard.press('Control+Space');
    await page.getByRole('menuitem', { name: 'Settings' }).click();
    await page.waitForTimeout(1000);

    // Navigate to Users section — click the "Open Users settings" card in the overview
    const usersCard = page.getByRole('button', { name: /open users settings/i });
    await expect(usersCard).toBeVisible({ timeout: 5000 });
    await usersCard.click();
    await page.waitForTimeout(500);

    // The multi-user toggle should be visible
    const toggle = page
      .getByText('Multi-user environment')
      .or(page.getByText('Entorno multi-usuario'));
    await expect(toggle).toBeVisible({ timeout: 5000 });
  });
});
