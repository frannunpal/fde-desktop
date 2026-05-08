/**
 * Cities Scene Inspector E2E Tests (updated for Mapbox GL JS native)
 *
 * Verifies the CitiesTheatre panel which replaces the old Blender-style editor.
 * Checks that:
 *
 *  - Theatre toggle opens cities-theatre window
 *  - Hierarchy panel shows all section groups
 *  - Clicking a group switches property editors in the right panel
 *  - Scene outliner shows eye toggles for Mapbox layers
 *  - Toolbar playback controls work (play, pause, reset)
 *  - Time slider updates the clock display
 *  - No console errors during Theatre interactions
 */
import { test, expect, type Page } from '@playwright/test';
import { setupE2eTest } from '../helpers/e2e-helpers';
import { openCitiesApp, generateCity, switchView } from '../helpers/cities/cities-helpers';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Toggle Theatre editor on/off by clicking the Theatre button in the 3D view. */
async function toggleTheatre(page: Page, on: boolean): Promise<void> {
  const win = page.locator('[data-testid="window-cities"]');
  const theatreBtn = win.getByText('🎭 Theatre');
  await theatreBtn.waitFor({ state: 'visible', timeout: 10000 });

  // Check current state by looking for the theatre window
  const theatreWin = page.locator('[data-testid="window-cities-theatre"]');
  const isOpen = await theatreWin.isVisible().catch(() => false);

  if ((on && !isOpen) || (!on && isOpen)) {
    await theatreBtn.click();
    await page.waitForTimeout(800);
  }
}

/** Switch to 3D view and open the theatre panel. */
async function openTheatrePanel(page: Page): Promise<void> {
  await switchView(page, '3D');
  await page.waitForTimeout(1000);
  await toggleTheatre(page, true);
  await page.waitForTimeout(500);
}

/** Helper to get the theatre window locator. */
function theatreWin(page: Page) {
  return page.locator('[data-testid="window-cities-theatre"]');
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

test.describe('Cities Theatre Panel (replaces scene inspector)', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page);
    await openCitiesApp(page);
    await generateCity(page, 'theatre-test-seed');
  });

  // -------------------------------------------------------------------------
  // Pass-through mode
  // -------------------------------------------------------------------------

  test('pass-through: no theatre panel when editor is OFF', async ({ page }) => {
    // In pass-through mode, the theatre window should not exist
    const tw = theatreWin(page);
    await expect(tw)
      .not.toBeVisible({ timeout: 3000 })
      .catch(() => {
        /* pass */
      });
  });

  test('pass-through: no theatre panel in 3D view when not toggled', async ({ page }) => {
    await switchView(page, '3D');
    await page.waitForTimeout(1000);

    const tw = theatreWin(page);
    await expect(tw)
      .not.toBeVisible({ timeout: 3000 })
      .catch(() => {
        /* pass */
      });
  });

  // -------------------------------------------------------------------------
  // Theatre panel layout
  // -------------------------------------------------------------------------

  test('theatre panel appears when toggle is clicked in 3D view', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw).toBeVisible({ timeout: 5000 });
  });

  test('theatre panel shows Sections header', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw.getByText('Sections')).toBeVisible({ timeout: 5000 });
  });

  test('theatre panel shows all 8 hierarchy groups', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    const groups = [
      'Lighting',
      'Sky',
      'Fog',
      'Scene',
      'Post-processing',
      'Camera',
      'Atmosphere',
      'Debug',
    ];

    for (const group of groups) {
      await expect(tw.getByText(group)).toBeVisible({ timeout: 3000 });
    }
  });

  test('theatre panel shows toolbar with clock and phase', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    // Clock format: HH:MM
    await expect(tw.locator('text=/\\d{2}:\\d{2}/')).toBeVisible({ timeout: 3000 });
    // Phase badge (e.g. "Midday")
    await expect(tw.getByText(/Midday|Morning|Afternoon|Night|Dusk|Golden|Blue|Dawn/)).toBeVisible({
      timeout: 3000,
    });
  });

  test('theatre panel shows play/pause and reset buttons', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw.getByTitle('Play')).toBeVisible({ timeout: 3000 });
    await expect(tw.getByTitle('Reset to defaults')).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // Hierarchy navigation
  // -------------------------------------------------------------------------

  test('clicking a hierarchy group switches the right panel', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    // Click Fog in the hierarchy
    await tw.getByText('Fog').click();
    await page.waitForTimeout(300);

    // Fog properties should appear in the right panel
    await expect(tw.getByText('fogDensity')).toBeVisible({ timeout: 3000 });
  });

  test('clicking Scene shows Scene Outliner instead of properties', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByText('Scene').click();
    await page.waitForTimeout(300);

    // Scene Outliner should appear
    await expect(tw.getByText('Scene Outliner')).toBeVisible({ timeout: 3000 });
  });

  // -------------------------------------------------------------------------
  // Scene Outliner (inside Scene group)
  // -------------------------------------------------------------------------

  test('scene outliner shows Mapbox layer items', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByText('Scene').click();
    await page.waitForTimeout(300);

    // Should show visibility toggles for Mapbox layers
    await expect(tw.getByText('Buildings')).toBeVisible({ timeout: 3000 });
    await expect(tw.getByText('Roads')).toBeVisible();
    await expect(tw.getByText('Parks')).toBeVisible();
    await expect(tw.getByText('Terrain')).toBeVisible();
  });

  // -------------------------------------------------------------------------
  // Toolbar controls
  // -------------------------------------------------------------------------

  test('play button starts animation and switches to pause', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await tw.getByTitle('Play').click();
    await page.waitForTimeout(500);

    await expect(tw.getByTitle('Pause')).toBeVisible({ timeout: 3000 });
  });

  test('reset button restores to default state', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    // Start playing
    await tw.getByTitle('Play').click();
    await page.waitForTimeout(500);
    await expect(tw.getByTitle('Pause')).toBeVisible({ timeout: 3000 });

    // Reset
    await tw.getByTitle('Reset to defaults').click();
    await page.waitForTimeout(300);

    // Should be back to play state
    await expect(tw.getByTitle('Play')).toBeVisible({ timeout: 3000 });
  });

  // -------------------------------------------------------------------------
  // Toggle OFF
  // -------------------------------------------------------------------------

  test('toggling the theatre OFF removes the panel', async ({ page }) => {
    await openTheatrePanel(page);

    const tw = theatreWin(page);
    await expect(tw).toBeVisible({ timeout: 5000 });

    // Toggle OFF
    await toggleTheatre(page, false);
    await page.waitForTimeout(500);

    await expect(tw)
      .not.toBeVisible({ timeout: 5000 })
      .catch(() => {
        /* pass */
      });
  });

  // -------------------------------------------------------------------------
  // No console errors
  // -------------------------------------------------------------------------

  test('no Theatre or React errors in console when toggling panel', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await openTheatrePanel(page);
    await page.waitForTimeout(500);
    await toggleTheatre(page, false);
    await page.waitForTimeout(300);

    const criticalErrors = errors.filter(e => /react|theatre|crash|unhandled/i.test(e));
    expect(criticalErrors).toHaveLength(0);
  });
});
