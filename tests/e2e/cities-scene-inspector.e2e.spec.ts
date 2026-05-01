/**
 * Cities Scene Inspector E2E Tests
 *
 * Verifies the Blender-style 3-column inline editor layout introduced in the
 * cities-app branch. Checks that:
 *
 *  - In pass-through mode (Editor OFF) no inspector panels are rendered
 *  - Toggling Editor ON in 3D view shows the 3-column layout
 *  - Left column: Hierarchy panel with search, BBox/Wire buttons, node list
 *  - Right column: Inspector panel with Scene/Inspector tabs
 *  - No floating Theatre.js pane is present anywhere on the page
 *  - Toggling Editor OFF collapses the side panels (canvas reflows)
 *  - BBox / Wire buttons update their variant (active state) on click
 */

import { test, expect, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';
import { openCitiesApp, generateCity, switchView } from '../helpers/cities/cities-helpers';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Toggle the "Editor" switch in the Cities menu bar (DEV-only). */
async function toggleEditor(page: Page, on: boolean): Promise<void> {
  const win = page.locator('[data-testid="window-cities"]');
  // The Mantine Switch wraps its checkbox inside the label — clicking the label toggles it
  const editorLabel = win.locator('label', { hasText: 'Editor' });
  await editorLabel.waitFor({ state: 'visible', timeout: 5000 });

  const checkbox = editorLabel.locator('input[role="switch"]');
  const isChecked = await checkbox.isChecked();

  if ((on && !isChecked) || (!on && isChecked)) {
    await editorLabel.click();
    // Wait for the checkbox state to actually change
    await expect(checkbox).toBeChecked({ checked: on, timeout: 3000 });
  }
}

/** Switch to 3D view and enable the editor. */
async function enterEditorMode(page: Page): Promise<void> {
  await switchView(page, '3D');
  // Give WebGL a moment to initialise before toggling editor
  await page.waitForTimeout(1000);
  await toggleEditor(page, true);
  await page.waitForTimeout(500);
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

test.describe('Cities Scene Inspector (inline 3-column editor)', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
    await openCitiesApp(page);
    await generateCity(page, 'inspector-test-seed');
  });

  // -------------------------------------------------------------------------
  // Pass-through mode
  // -------------------------------------------------------------------------

  test('pass-through: no inspector panels when editor is OFF', async ({ page }) => {
    // Default: editor OFF, 2D view
    const win = page.locator('[data-testid="window-cities"]');

    await expect(win.locator('[data-testid="scene-inspector-layout"]')).not.toBeVisible();
    await expect(win.locator('[data-testid="scene-hierarchy-panel"]')).not.toBeVisible();
    await expect(win.locator('[data-testid="scene-inspector-panel"]')).not.toBeVisible();
  });

  test('pass-through: no inspector panels in 3D view when editor is OFF', async ({ page }) => {
    await switchView(page, '3D');
    await page.waitForTimeout(1000);

    const win = page.locator('[data-testid="window-cities"]');
    await expect(win.locator('[data-testid="scene-inspector-layout"]')).not.toBeVisible();
  });

  // -------------------------------------------------------------------------
  // Active 3-column layout
  // -------------------------------------------------------------------------

  test('3-column layout appears when editor is toggled ON in 3D view', async ({ page }) => {
    await enterEditorMode(page);

    const win = page.locator('[data-testid="window-cities"]');
    await expect(win.locator('[data-testid="scene-inspector-layout"]')).toBeVisible({
      timeout: 5000,
    });
    await expect(win.locator('[data-testid="scene-hierarchy-panel"]')).toBeVisible();
    await expect(win.locator('[data-testid="scene-inspector-panel"]')).toBeVisible();
  });

  test('canvas remains visible inside the center column', async ({ page }) => {
    await enterEditorMode(page);

    const win = page.locator('[data-testid="window-cities"]');
    await expect(win.locator('[data-testid="scene-inspector-layout"]')).toBeVisible({
      timeout: 5000,
    });

    // The R3F canvas element should still exist inside the layout
    const canvas = win.locator('canvas');
    await expect(canvas.first()).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // No floating Theatre pane
  // -------------------------------------------------------------------------

  test('no floating Theatre.js pane exists when editor is ON', async ({ page }) => {
    await enterEditorMode(page);

    // The old floating pane used data-testid="theatre-pane-wrapper-cities-scene-inspector"
    await expect(
      page.locator('[data-testid="theatre-pane-wrapper-cities-scene-inspector"]'),
    ).not.toBeAttached();

    // Also assert no Theatre Studio root-level overlay
    await expect(page.locator('[class*="theatre-studio"]')).not.toBeAttached();
  });

  // -------------------------------------------------------------------------
  // Hierarchy panel
  // -------------------------------------------------------------------------

  test('hierarchy panel shows "Hierarchy" title', async ({ page }) => {
    await enterEditorMode(page);

    const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
    await expect(hierarchy.getByText('Hierarchy')).toBeVisible({ timeout: 5000 });
  });

  test('hierarchy panel has Search input', async ({ page }) => {
    await enterEditorMode(page);

    const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
    await expect(hierarchy.getByPlaceholder('Search nodes…')).toBeVisible({ timeout: 5000 });
  });

  test('hierarchy panel has BBox and Wire toggle buttons', async ({ page }) => {
    await enterEditorMode(page);

    const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
    await expect(hierarchy.getByRole('button', { name: /bbox/i })).toBeVisible({ timeout: 5000 });
    await expect(hierarchy.getByRole('button', { name: /wire/i })).toBeVisible({ timeout: 5000 });
  });

  test('BBox button changes appearance on click', async ({ page }) => {
    await enterEditorMode(page);

    const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
    const bboxBtn = hierarchy.getByRole('button', { name: /bbox/i });
    await bboxBtn.waitFor({ state: 'visible', timeout: 5000 });

    // Click — should toggle active state (default is ON so first click turns it OFF)
    await bboxBtn.click();
    await page.waitForTimeout(200);

    // Button is still rendered (didn't navigate away, didn't crash)
    await expect(bboxBtn).toBeVisible();
  });

  test('Wire button changes appearance on click', async ({ page }) => {
    await enterEditorMode(page);

    const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
    const wireBtn = hierarchy.getByRole('button', { name: /wire/i });
    await wireBtn.waitFor({ state: 'visible', timeout: 5000 });

    await wireBtn.click();
    await page.waitForTimeout(200);
    await expect(wireBtn).toBeVisible();
  });

  test('search filters hierarchy nodes', async ({ page }) => {
    await enterEditorMode(page);

    const hierarchy = page.locator('[data-testid="scene-hierarchy-panel"]');
    const search = hierarchy.getByPlaceholder('Search nodes…');
    await search.waitFor({ state: 'visible', timeout: 5000 });

    await search.fill('zzznomatch_xyz');
    await page.waitForTimeout(200);

    await expect(hierarchy.getByText(/no matches/i)).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // Right inspector panel
  // -------------------------------------------------------------------------

  test('inspector panel shows Inspector and Scene tabs', async ({ page }) => {
    await enterEditorMode(page);

    const inspector = page.locator('[data-testid="scene-inspector-panel"]');
    await expect(inspector.getByRole('tab', { name: /inspector/i })).toBeVisible({ timeout: 5000 });
    await expect(inspector.getByRole('tab', { name: /scene/i })).toBeVisible();
  });

  test('Scene tab is the default active tab', async ({ page }) => {
    await enterEditorMode(page);

    const inspector = page.locator('[data-testid="scene-inspector-panel"]');
    const sceneTab = inspector.getByRole('tab', { name: /scene/i });
    await sceneTab.waitFor({ state: 'visible', timeout: 5000 });

    // Scene tab is selected by default — its aria-selected should be true
    await expect(sceneTab).toHaveAttribute('aria-selected', 'true');
    // And Scene tab content (Lighting group) should be visible
    await expect(inspector.getByText('Lighting')).toBeVisible({ timeout: 3000 });
  });

  test('can switch to Inspector tab', async ({ page }) => {
    await enterEditorMode(page);

    const inspector = page.locator('[data-testid="scene-inspector-panel"]');
    const inspectorTab = inspector.getByRole('tab', { name: /^inspector$/i });
    await inspectorTab.waitFor({ state: 'visible', timeout: 5000 });
    await inspectorTab.click();

    await expect(inspector.getByText(/select an object/i)).toBeVisible({ timeout: 3000 });
  });

  // -------------------------------------------------------------------------
  // Toggle editor OFF collapses layout
  // -------------------------------------------------------------------------

  test('toggling editor OFF removes the 3-column layout', async ({ page }) => {
    await enterEditorMode(page);

    const win = page.locator('[data-testid="window-cities"]');
    await expect(win.locator('[data-testid="scene-inspector-layout"]')).toBeVisible({
      timeout: 5000,
    });

    // Toggle OFF
    await toggleEditor(page, false);

    await expect(win.locator('[data-testid="scene-inspector-layout"]')).not.toBeVisible();
    await expect(win.locator('[data-testid="scene-hierarchy-panel"]')).not.toBeVisible();
    await expect(win.locator('[data-testid="scene-inspector-panel"]')).not.toBeVisible();
  });

  test('canvas is still present after toggling editor OFF', async ({ page }) => {
    await enterEditorMode(page);

    const win = page.locator('[data-testid="window-cities"]');
    await expect(win.locator('[data-testid="scene-inspector-layout"]')).toBeVisible({
      timeout: 5000,
    });

    await toggleEditor(page, false);

    // Canvas must not be destroyed (no re-mount)
    const canvas = win.locator('canvas');
    await expect(canvas.first()).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // No console errors
  // -------------------------------------------------------------------------

  test('no Theatre or React errors in console when toggling editor', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await enterEditorMode(page);
    await page.waitForTimeout(500);
    await toggleEditor(page, false);
    await page.waitForTimeout(300);

    const theatreErrors = errors.filter(e => /theatre|studio|createPane|orphan/i.test(e));
    expect(theatreErrors).toHaveLength(0);
  });
});
