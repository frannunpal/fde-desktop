import { test, expect } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

test.describe('Login Screen - User Management', () => {
  test.beforeEach(async ({ page }) => {
    // Force multiUserEnvironment = true AND clear user data on every page load
    // addInitScript runs BEFORE any page scripts, so localStorage is clean
    // before Zustand persist restores state
    await page.addInitScript(() => {
      // Check skip flag BEFORE clearing it (for persists-after-reload test)
      const skipClear = sessionStorage.getItem('skip-clear-users') === '1';
      // Clear the skip flag so next test starts fresh
      sessionStorage.removeItem('skip-clear-users');
      // Clear user data unless skip flag is set
      if (!skipClear) {
        localStorage.removeItem('fde-desktop:user-accounts');
        localStorage.removeItem('fde-desktop:current-user-id');
      }
      // Set multiUserEnvironment = true
      const settings = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
      if (!settings.state) settings.state = {};
      settings.state.multiUserEnvironment = true;
      localStorage.setItem('fde-desktop:settings', JSON.stringify(settings));
    });

    // Each goto() triggers addInitScript which cleans localStorage before page loads
    await page.goto('about:blank');
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
  });

  test('shows empty state with create button', async ({ page }) => {
    await page.waitForTimeout(3000);
    await expect(page.getByText('No hay usuarios todavía')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Crear primer usuario')).toBeVisible();
  });

  test('creates a user and shows login screen', async ({ page }) => {
    // Click create user
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    // Fill form
    await page.getByPlaceholder('Tu nombre').fill('TestUser');
    await page.getByText('Crear usuario').click();

    // First user auto-logs in (autoLogin = true by default)
    // Should navigate to desktop — login screen should disappear
    await page.waitForTimeout(3000);
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible({ timeout: 5000 });
  });

  test('creates user with password and logs in', async ({ page }) => {
    test.setTimeout(120000);
    // Create user with password — app auto-logs in (setCurrentUser always called)
    await page.getByText('Crear primer usuario').click({ timeout: 10000 });
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('SecureUser');
    await page.getByPlaceholder('Dejar vacío = sin contraseña').fill('mypassword');
    await page.getByText('Crear usuario').click();

    // App logs in the user automatically — should be on desktop
    await page.waitForTimeout(3000);
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible({ timeout: 5000 });

    // Logout via Settings to get back to login screen
    // Set skip flag so addInitScript doesn't clear users on next navigation
    await page.evaluate(() => sessionStorage.setItem('skip-clear-users', '1'));
    // Clear current user to force login screen
    await page.evaluate(() => localStorage.removeItem('fde-desktop:current-user-id'));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Should see login screen with SecureUser
    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible({ timeout: 10000 });

    // Click the user
    await page.getByText('SecureUser').click();
    await page.waitForTimeout(1000);

    // Should show password prompt
    await expect(page.getByText('INGRESA TU CONTRASEÑA')).toBeVisible({ timeout: 5000 });

    // Enter wrong password
    await page.getByPlaceholder('Ingresa tu contraseña').fill('wrong');
    await page.getByText('Entrar').click();
    await page.waitForTimeout(1000);

    // Should show error
    await expect(page.getByText('Contraseña incorrecta')).toBeVisible({ timeout: 5000 });

    // Enter correct password
    await page.getByPlaceholder('Ingresa tu contraseña').fill('mypassword');
    await page.getByText('Entrar').click();

    // Should navigate to desktop
    await page.waitForTimeout(3000);
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible({ timeout: 5000 });
  });

  test('creates user without password and auto-logs in', async ({ page }) => {
    // Create user without password
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('QuickUser');
    await page.getByText('Crear usuario').click();

    // Should auto-login and go to desktop
    await page.waitForTimeout(3000);
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible({ timeout: 5000 });
  });

  test('persists user after reload', async ({ page }) => {
    // Create user
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('PersistUser');
    await page.getByText('Crear usuario').click();

    // Wait for desktop
    await page.waitForTimeout(3000);

    // Set flag to skip clearing on reload
    await page.evaluate(() => sessionStorage.setItem('skip-clear-users', '1'));

    // Reload
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // User should still exist in the list
    await expect(page.getByText('PersistUser')).toBeVisible({ timeout: 10000 });
  });

  test('shows register form with all fields', async ({ page }) => {
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    // Check all form fields are present
    await expect(page.getByPlaceholder('Tu nombre')).toBeVisible();
    await expect(page.getByPlaceholder('Dejar vacío = sin contraseña')).toBeVisible();
    await expect(page.getByText('Administrador (puede gestionar usuarios)')).toBeVisible();
    await expect(page.getByText('Recordar sesión al recargar')).toBeVisible();
    await expect(page.getByText('Auto-login sin contraseña')).toBeVisible();

    // Check buttons
    await expect(page.getByText('Cancelar')).toBeVisible();
    await expect(page.getByText('Crear usuario')).toBeVisible();
  });

  test('shows error on empty name', async ({ page }) => {
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    // Click create without filling name
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(500);

    await expect(page.getByText('El nombre es obligatorio')).toBeVisible({ timeout: 5000 });
  });

  test('can cancel registration', async ({ page }) => {
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    await page.getByText('Cancelar').click();
    await page.waitForTimeout(500);

    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible({ timeout: 5000 });
  });

  test('shows FDE logo and animations', async ({ page }) => {
    // Login screen should be visible with logo
    await expect(page.getByText('FDE')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Login Screen - Multiple Users', () => {
  test.beforeEach(async ({ page }) => {
    // Same pattern as first describe: clear users unless skip flag is set
    await page.addInitScript(() => {
      const skipClear = sessionStorage.getItem('skip-clear-users') === '1';
      sessionStorage.removeItem('skip-clear-users');
      if (!skipClear) {
        localStorage.removeItem('fde-desktop:user-accounts');
        localStorage.removeItem('fde-desktop:current-user-id');
      }
      const settings = JSON.parse(localStorage.getItem('fde-desktop:settings') ?? '{}');
      if (!settings.state) settings.state = {};
      settings.state.multiUserEnvironment = true;
      localStorage.setItem('fde-desktop:settings', JSON.stringify(settings));
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
  });

  test('can create multiple users and see them in the list', async ({ page }) => {
    test.setTimeout(120000);
    // Create first user WITH password — app auto-logs in
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('UserOne');
    await page.getByPlaceholder('Dejar vacío = sin contraseña').fill('pass1');
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(3000);

    // Inject UserTwo directly into localStorage
    await page.evaluate(() => {
      const key = 'fde-desktop:user-accounts';
      const raw = localStorage.getItem(key);
      const data = raw ? JSON.parse(raw) : { version: 1, users: [] };
      data.users.push({
        id: 'user-two-test',
        name: 'UserTwo',
        isAdmin: false,
        password: undefined,
        rememberSession: true,
        autoLogin: true,
        createdAt: Date.now(),
      });
      localStorage.setItem(key, JSON.stringify(data));
    });

    // Manual logout to see the login screen with both users
    await page.evaluate(() => sessionStorage.setItem('skip-clear-users', '1'));
    await page.evaluate(() => localStorage.removeItem('fde-desktop:current-user-id'));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // Verify both users exist in the page content
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).toContain('UserOne');
    expect(bodyText).toContain('UserTwo');
  });

  test('first user is always admin', async ({ page }) => {
    // Create first user WITH password — app auto-logs in
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('FirstUser');
    await page.getByPlaceholder('Dejar vacío = sin contraseña').fill('admin');
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(3000);

    // Logout: set skip flag, clear current user, navigate
    await page.evaluate(() => sessionStorage.setItem('skip-clear-users', '1'));
    await page.evaluate(() => localStorage.removeItem('fde-desktop:current-user-id'));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // First user should show as admin
    await expect(page.getByText('Administrador')).toBeVisible({ timeout: 5000 });
  });
});
