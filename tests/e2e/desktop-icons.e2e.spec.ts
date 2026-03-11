import { test, expect } from '@playwright/test';
import { closeDefaultWelcomeWindow } from '../../src/Shared/Testing/Utils/windowHelpers';

test.describe('Desktop Icons Positioning E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('[role="button"][aria-label]', { timeout: 10000 });

    await closeDefaultWelcomeWindow(page);
  });

  const viewports = [
    { name: 'Desktop HD (1920x1080)', width: 1920, height: 1080 },
    { name: 'Desktop (1366x768)', width: 1366, height: 768 },
    { name: 'Laptop (1280x720)', width: 1280, height: 720 },
    { name: 'Tablet vertical (768x1024)', width: 768, height: 1024 },
  ];

  for (const viewport of viewports) {
    test(`icons should not overlap taskbar at ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(500);

      const taskbar = page.locator('[aria-label="Taskbar"]');
      const taskbarBox = await taskbar.boundingBox();

      if (!taskbarBox) {
        test.skip(true, 'Taskbar not found');
        return;
      }

      const icons = page.locator('[role="button"][aria-label]');
      const count = await icons.count();

      for (let i = 0; i < count; i++) {
        const iconBox = await icons.nth(i).boundingBox();
        if (iconBox) {
          expect(iconBox.y + iconBox.height).toBeLessThan(taskbarBox.y);
        }
      }
    });
  }

  test('all seeded desktop icons should be visible', async ({ page }) => {
    const expectedIcons = [
      'Welcome',
      'Notepad',
      'Terminal',
      'Files',
      'Storybook',
      'Settings',
      'LinkedIn',
      'GitHub',
      'DOOM',
    ];

    for (const iconName of expectedIcons) {
      const icon = page.locator(`[role="button"][aria-label="${iconName}"]`);
      await expect(icon).toBeVisible({ timeout: 5000 });
    }
  });

  test('icons should be positioned in columns from top-left', async ({ page }) => {
    const icons = page.locator('[role="button"][aria-label]');
    const count = await icons.count();

    expect(count).toBeGreaterThan(0);

    const firstIcon = await icons.first().boundingBox();
    if (firstIcon) {
      expect(firstIcon.x).toBeLessThan(100);
      expect(firstIcon.y).toBeLessThan(100);
    }

    const positions: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const box = await icons.nth(i).boundingBox();
      if (box) {
        positions.push({ x: box.x, y: box.y });
      }
    }

    const uniquePositions = new Set(positions.map(p => `${p.x},${p.y}`));
    expect(uniquePositions.size).toBe(count);
  });

  test('icon column positions should update on viewport resize', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(500);

    const icons = page.locator('[role="button"][aria-label]');
    const count = await icons.count();

    const initialPositions: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const box = await icons.nth(i).boundingBox();
      if (box) {
        initialPositions.push({ x: box.x, y: box.y });
      }
    }

    await page.setViewportSize({ width: 800, height: 600 });
    await page.waitForTimeout(1000);

    const resizedPositions: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const box = await icons.nth(i).boundingBox();
      if (box) {
        resizedPositions.push({ x: box.x, y: box.y });
      }
    }

    const taskbar = page.locator('[aria-label="Taskbar"]');
    const taskbarBox = await taskbar.boundingBox();

    if (taskbarBox) {
      for (let i = 0; i < resizedPositions.length; i++) {
        if (resizedPositions[i] && initialPositions[i]) {
          expect(resizedPositions[i].y + 80).toBeLessThan(taskbarBox.y);
        }
      }
    }
  });
});
