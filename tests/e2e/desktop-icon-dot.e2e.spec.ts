import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow, openAppFromLauncher } from '@/Shared/Testing/Utils';

test.describe('Desktop Icon Open Dot Indicator E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.evaluate(async () => {
      const databases = await indexedDB.databases();
      for (const db of databases) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
        }
      }
    });

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  // ── t_16e94e89: dot visible/oculto ──────────────────────────

  test('dot appears on desktop icon when app window is open', async ({ page }) => {
    // Open Notepad via launcher
    await openAppFromLauncher(page, 'notepad');

    // Wait for the window to appear
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Find the Notepad desktop icon and check for the openDot
    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    await expect(notepadIcon).toBeVisible();

    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });
  });

  test('dot disappears when app window is closed', async ({ page }) => {
    // Open and then close Notepad
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    // Verify dot is visible first
    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    // Close the window (force:true to bypass drag-handle interception)
    const closeButton = notepadWindow.locator('button[aria-label="Close"]');
    await closeButton.click({ force: true });
    await notepadWindow.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    await expect(notepadWindow).not.toBeVisible({ timeout: 5000 });

    // Dot should be gone
    await expect(dot).not.toBeVisible({ timeout: 3000 });
  });

  test('dot stays visible when app window is minimized (app is still open)', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    // Minimize the window
    const minimizeButton = notepadWindow.locator('button[aria-label="Minimize"]');
    await minimizeButton.click();
    await expect(notepadWindow).not.toBeVisible({ timeout: 5000 });

    // Dot should stay visible (minimized windows still show dot — app is open)
    await expect(dot).toBeVisible({ timeout: 3000 });
  });

  test('dot does NOT appear for file icons (non-app shortcuts)', async ({ page }) => {
    // Open Files app — the desktop icon for "Files" is an app shortcut
    await openAppFromLauncher(page, 'files');
    const filesWindow = page.locator('[data-testid="window-files"]');
    await expect(filesWindow).toBeVisible({ timeout: 5000 });

    // The Files app shortcut should have a dot
    const filesIcon = page.locator('[role="button"][aria-label="Files"]');
    const dot = filesIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    // But file icons on the desktop (e.g., any document) should NOT have a dot
    // even when the Files app is open — the dot is only for app shortcuts
    const allDots = page.locator('[class*="openDot"]');
    const dotCount = await allDots.count();
    // Only the Files app shortcut should have a dot (1 dot total)
    expect(dotCount).toBe(1);
  });

  // ── t_b2620282: pill inverse, pulso, visibilidad cross-wallpaper ──

  test('openDot uses mix-blend-mode: difference for cross-wallpaper visibility', async ({
    page,
  }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    // Verify mix-blend-mode: difference — this ensures the dot is visible
    // regardless of wallpaper color (inverse pill effect)
    const mixBlendMode = await dot.evaluate(el => window.getComputedStyle(el).mixBlendMode);
    expect(mixBlendMode).toBe('difference');
  });

  test('openDot has pulse animation', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    // Verify the animation is present
    const animationName = await dot.evaluate(el => window.getComputedStyle(el).animationName);
    expect(animationName).toContain('indicatorPulse');
  });

  test('openDot is a pill shape (rounded rectangle, wider than tall)', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    const box = await dot.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      // Pill shape: width should be greater than height
      expect(box.width).toBeGreaterThan(box.height);
      // Border radius should create pill ends
      const borderRadius = await dot.evaluate(el => window.getComputedStyle(el).borderRadius);
      expect(borderRadius).not.toBe('0px');
    }
  });

  test('openDot is white with glow shadow', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    // Verify white background
    const bgColor = await dot.evaluate(el => window.getComputedStyle(el).backgroundColor);
    // Should be white (rgb(255, 255, 255) or #ffffff)
    expect(bgColor).toMatch(/rgb\(255,\s*255,\s*255\)/);

    // Verify box-shadow (glow effect) is present
    const boxShadow = await dot.evaluate(el => window.getComputedStyle(el).boxShadow);
    expect(boxShadow).not.toBe('none');
  });

  test('openDot is positioned at bottom-center of the icon', async ({ page }) => {
    await openAppFromLauncher(page, 'notepad');
    const notepadWindow = page.locator('[data-testid="window-notepad"]');
    await expect(notepadWindow).toBeVisible({ timeout: 5000 });

    const notepadIcon = page.locator('[role="button"][aria-label="Notepad"]');
    const dot = notepadIcon.locator('[class*="openDot"]');
    await expect(dot).toBeVisible({ timeout: 3000 });

    const iconBox = await notepadIcon.boundingBox();
    const dotBox = await dot.boundingBox();

    expect(iconBox).not.toBeNull();
    expect(dotBox).not.toBeNull();

    if (iconBox && dotBox) {
      // Dot should be below the icon's vertical center (bottom area)
      const iconCenterY = iconBox.y + iconBox.height / 2;
      expect(dotBox.y).toBeGreaterThan(iconCenterY);

      // Dot should be horizontally centered within the icon
      const iconCenterX = iconBox.x + iconBox.width / 2;
      const dotCenterX = dotBox.x + dotBox.width / 2;
      expect(Math.abs(dotCenterX - iconCenterX)).toBeLessThan(iconBox.width / 2);
    }
  });

  test('multiple open apps each show their own dot', async ({ page }) => {
    // Open two apps
    await openAppFromLauncher(page, 'notepad');
    await expect(page.locator('[data-testid="window-notepad"]')).toBeVisible({ timeout: 5000 });

    await openAppFromLauncher(page, 'files');
    await expect(page.locator('[data-testid="window-files"]')).toBeVisible({ timeout: 5000 });

    // Both icons should have dots
    const notepadDot = page
      .locator('[role="button"][aria-label="Notepad"]')
      .locator('[class*="openDot"]');
    const filesDot = page
      .locator('[role="button"][aria-label="Files"]')
      .locator('[class*="openDot"]');

    await expect(notepadDot).toBeVisible({ timeout: 3000 });
    await expect(filesDot).toBeVisible({ timeout: 3000 });

    // Total dots should be exactly 2
    const allDots = page.locator('[class*="openDot"]');
    await expect(allDots).toHaveCount(2);
  });
});
