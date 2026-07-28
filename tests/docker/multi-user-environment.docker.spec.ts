import { test, expect, type Page } from '@playwright/test';

/**
 * Docker tests for multiUserEnvironment behavior.
 *
 * In Docker, multiUserEnvironment defaults to false (set by VITE_MULTI_USER_ENV=false).
 * These tests verify both modes work correctly in the Docker environment.
 */

async function setMultiUserEnv(page: Page, enabled: boolean): Promise<void> {
  await page.addInitScript((env: boolean) => {
    const settings = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
    if (!settings.state) settings.state = {};
    settings.state.multiUserEnvironment = env;
    localStorage.setItem('fde-desktop:settings', JSON.stringify(settings));
    localStorage.removeItem('fde-desktop:user-accounts');
    localStorage.removeItem('fde-desktop:current-user-id');
  }, enabled);
}

test.describe('Docker: multiUserEnvironment — single-user mode (false)', () => {
  test.beforeEach(async ({ page }) => {
    await setMultiUserEnv(page, false);
  });

  test('auto-logins with DEFAULT_USER — no login screen', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should see the desktop, not the login screen
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });

  test('can open terminal without manual login', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });

    // Open launcher and click Terminal menuitem (avoids sidebar interception)
    await page.keyboard.press('Control+Space');
    await page.waitForTimeout(500);
    await page.getByRole('menuitem', { name: 'Terminal' }).first().click();

    // Terminal should open
    await expect(page.getByRole('textbox', { name: 'Terminal input' })).toBeVisible({
      timeout: 10000,
    });
  });

  test('reload keeps auto-login with DEFAULT_USER', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });

    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });

  test('file system works with DEFAULT_USER', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });

    // Desktop should have app icons (FS initialized with seed files)
    // The desktop shows buttons for files/folders from the filesystem
    const desktopButtons = page.locator('button:has(p)').filter({ hasText: /wiki|Welcome|Files/i });
    await expect(desktopButtons.first()).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Docker: multiUserEnvironment — multi-user mode (true)', () => {
  test.beforeEach(async ({ page }) => {
    await setMultiUserEnv(page, true);
  });

  test('shows login screen when no users exist', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('No hay usuarios todavía')).toBeVisible();
  });

  test('can register a new user and reach desktop', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.getByText('Crear primer usuario').click();
    await page.getByPlaceholder('Tu nombre').fill('DockerUser');
    await page.getByRole('button', { name: 'Crear usuario' }).click();

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });
  });

  test('auto-login works for multi-user account with autoLogin + no password', async ({ page }) => {
    await page.addInitScript(() => {
      const testUser = {
        id: 'usr_auto',
        name: 'AutoUser',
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

    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });

  test('auto-login works for multi-user account with password + autoLogin', async ({ page }) => {
    await page.addInitScript(() => {
      const testUser = {
        id: 'usr_pw',
        name: 'PwAuto',
        isAdmin: true,
        password: 'h_hashedpassword',
        rememberSession: true,
        autoLogin: true,
        createdAt: Date.now(),
      };
      localStorage.setItem(
        'fde-desktop:user-accounts',
        JSON.stringify({ version: 1, users: [testUser] }),
      );
      localStorage.setItem('fde-desktop:current-user-id', 'usr_pw');
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // With autoLogin: true, should auto-login even with password
    await expect(page.locator('[aria-label="Taskbar"]')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible();
  });
});
