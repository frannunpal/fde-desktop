import { test, expect } from '@playwright/test';

test.describe('Login Screen - User Management', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage to start fresh
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('shows empty state with create button', async ({ page }) => {
    await page.waitForTimeout(3000);
    await expect(page.getByText('No hay usuarios todavía')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Crear primer usuario')).toBeVisible();
  });

  test('creates a user and shows login screen', async ({ page }) => {
    await page.waitForTimeout(3000);

    // Click create user
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    // Fill form
    await page.getByPlaceholder('Tu nombre').fill('TestUser');
    await page.getByText('Crear usuario').click();

    // Should show the user in the list
    await page.waitForTimeout(2000);
    await expect(page.getByText('TestUser')).toBeVisible({ timeout: 10000 });
  });

  test('creates user with password and logs in', async ({ page }) => {
    await page.waitForTimeout(3000);

    // Create user with password
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('SecureUser');
    await page.getByPlaceholder('Dejar vacío = sin contraseña').fill('mypassword');
    await page.getByText('Crear usuario').click();

    // Should be logged in (auto-login since no password was set... wait, password IS set)
    // With password, autoLogin is false by default, so we should see the login screen
    await page.waitForTimeout(2000);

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
    // Check that we're no longer on the login screen
    await expect(page.getByText('SELECCIONA UN USUARIO')).not.toBeVisible({ timeout: 5000 });
  });

  test('creates user without password and auto-logs in', async ({ page }) => {
    await page.waitForTimeout(3000);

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
    await page.waitForTimeout(3000);

    // Create user
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('PersistUser');
    await page.getByText('Crear usuario').click();

    // Wait for desktop
    await page.waitForTimeout(3000);

    // Reload
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // User should still exist in the list
    await expect(page.getByText('PersistUser')).toBeVisible({ timeout: 10000 });
  });

  test('shows register form with all fields', async ({ page }) => {
    await page.waitForTimeout(3000);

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
    await page.waitForTimeout(3000);

    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    // Click create without filling name
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(500);

    await expect(page.getByText('El nombre es obligatorio')).toBeVisible({ timeout: 5000 });
  });

  test('can cancel registration', async ({ page }) => {
    await page.waitForTimeout(3000);

    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);

    await page.getByText('Cancelar').click();
    await page.waitForTimeout(500);

    await expect(page.getByText('SELECCIONA UN USUARIO')).toBeVisible({ timeout: 5000 });
  });

  test('shows FDE logo and animations', async ({ page }) => {
    await page.waitForTimeout(3000);

    await expect(page.getByText('FDE')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Login Screen - Multiple Users', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState('networkidle');
  });

  test('can create multiple users and see them in the list', async ({ page }) => {
    await page.waitForTimeout(3000);

    // Create first user
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('UserOne');
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(2000);

    // Create second user
    await page.getByText('Crear nuevo usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('UserTwo');
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(2000);

    // Both should be visible
    await expect(page.getByText('UserOne')).toBeVisible();
    await expect(page.getByText('UserTwo')).toBeVisible();
  });

  test('first user is always admin', async ({ page }) => {
    await page.waitForTimeout(3000);

    // Create first user (should be admin even if not toggled)
    await page.getByText('Crear primer usuario').click();
    await page.waitForTimeout(1000);
    await page.getByPlaceholder('Tu nombre').fill('FirstUser');
    await page.getByText('Crear usuario').click();
    await page.waitForTimeout(2000);

    // First user should show as admin
    await expect(page.getByText('Administrador')).toBeVisible({ timeout: 5000 });
  });
});
