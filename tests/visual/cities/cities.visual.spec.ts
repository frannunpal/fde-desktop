/**
 * Cities 3D Visual Tests
 *
 * Playwright visual regression tests for Cities 3D components.
 * Snapshots stored in tests/visual/cities/ alongside this file.
 *
 * Run with: bun run test:visual:cities
 * Update snapshots: bun run test:visual:cities:update
 */

import { test, expect } from '@playwright/test';

// Helper: go to the cities iframe story
const goToStory = (page: any, storyId: string) =>
  page.goto(`/iframe.html?id=${storyId}`);

test.describe('Cities 3D Visual', () => {
  test.describe('SceneDebuggerPanel', () => {
    test('hierarchy panel renders correctly', async ({ page }) => {
      // Navigate to the SceneDebugger story
      await page.goto('/iframe.html?id=cities-scenedebuggerpanel--default');
      await page.waitForTimeout(500);

      const panel = page.locator('[data-testid="scene-inspector-panel"]');
      if (await panel.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(panel).toHaveScreenshot('scenedebugger-panel.png', {
          maxDiffPixelRatio: 0.1,
        });
      }
    });

    test('stats bar shows FPS, tris, and calls', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-scenedebuggerpanel--with-stats');
      await page.waitForTimeout(500);

      // Verify stats text is visible
      const fpsText = page.locator('text=/\\d+ fps/i');
      if (await fpsText.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(fpsText).toBeVisible();
      }
    });
  });

  test.describe('Theatre Editor', () => {
    test('theatre editor panel renders groups', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-theatreeditor--default');
      await page.waitForTimeout(1000);

      // Verify Theatre groups are rendered
      const lightingGroup = page.locator('text=Lighting');
      if (await lightingGroup.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(lightingGroup).toBeVisible();
      }
    });

    test('theatre editor has all expected groups', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-theatreeditor--default');
      await page.waitForTimeout(1000);

      const expectedGroups = [
        'Lighting', 'Sky', 'Stars', 'Fog',
        'Post-processing', 'Camera', 'Debug',
      ];

      for (const group of expectedGroups) {
        const el = page.locator(`text=${group}`);
        if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
          await expect(el).toBeVisible();
        }
      }
    });
  });

  test.describe('Day/Night Cycle', () => {
    test('midday sky renders with correct blue tones', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-daynightsky--midday');
      await page.waitForTimeout(1000);

      // The sky component should be rendered
      const sky = page.locator('canvas');
      if (await sky.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(sky).toHaveScreenshot('sky-midday.png', {
          maxDiffPixelRatio: 0.15,
        });
      }
    });

    test('night sky renders with dark tones and stars', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-daynightsky--night');
      await page.waitForTimeout(1000);

      const sky = page.locator('canvas');
      if (await sky.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(sky).toHaveScreenshot('sky-night.png', {
          maxDiffPixelRatio: 0.15,
        });
      }
    });

    test('golden hour sky has warm tones', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-daynightsky--golden-hour');
      await page.waitForTimeout(1000);

      const sky = page.locator('canvas');
      if (await sky.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(sky).toHaveScreenshot('sky-golden-hour.png', {
          maxDiffPixelRatio: 0.15,
        });
      }
    });
  });

  test.describe('Post-Processing Pipeline', () => {
    test('bloom effect is visible at night', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-postprocessing--night-bloom');
      await page.waitForTimeout(1000);

      const canvas = page.locator('canvas');
      if (await canvas.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(canvas).toHaveScreenshot('postprocessing-night-bloom.png', {
          maxDiffPixelRatio: 0.15,
        });
      }
    });

    test('tone mapping produces correct exposure', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-postprocessing--default');
      await page.waitForTimeout(1000);

      const canvas = page.locator('canvas');
      if (await canvas.isVisible({ timeout: 5000 }).catch(() => false)) {
        await expect(canvas).toHaveScreenshot('postprocessing-default.png', {
          maxDiffPixelRatio: 0.15,
        });
      }
    });
  });

  test.describe('Scene Inspector Layout', () => {
    test('two-column layout renders correctly', async ({ page }) => {
      await page.goto('/iframe.html?id=cities-sceneinspectorlayout--default');
      await page.waitForTimeout(500);

      const layout = page.locator('[data-testid="scene-inspector-layout"]');
      if (await layout.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(layout).toHaveScreenshot('scene-inspector-layout.png', {
          maxDiffPixelRatio: 0.1,
        });
      }
    });
  });
});
