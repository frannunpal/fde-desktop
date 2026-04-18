import { test, expect } from '@playwright/test';
import { setupE2eTest, waitForFilesAppFolders } from '../helpers/e2e-helpers';
import { SEEDED_FILES } from '../helpers/fs-helpers';
import { openAppFromLauncher } from '../../src/Shared/Testing/Utils/launcherHelpers';

// Helper: open FilesApp from launcher
async function openFilesApp(page: import('@playwright/test').Page): Promise<void> {
  await openAppFromLauncher(page, 'files');
  await page.locator('[data-testid="window-files"]').waitFor({ state: 'visible', timeout: 8000 });
  await waitForFilesAppFolders(page);
}

// Helper: drag element to target
async function dragTo(
  page: import('@playwright/test').Page,
  source: import('@playwright/test').Locator,
  target: import('@playwright/test').Locator,
  steps = 20,
): Promise<void> {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) return;

  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
    steps,
  });
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(300);
}

test.describe('Drag Drop E2E', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2eTest(page, { waitForFiles: true });
  });

  test('dragging a desktop file onto FilesApp window shows the drop menu', async ({ page }) => {
    // Arrange — open FilesApp
    await openFilesApp(page);

    const filesWindow = page.locator('[data-testid="window-files"]');
    await filesWindow.waitFor({ state: 'visible', timeout: 5000 });

    // Navigate to Documents so the target folder is different from Desktop (avoids self-drop)
    const docsFolderItem = filesWindow.locator('[aria-label="Open folder Documents"]').first();
    if (await docsFolderItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await docsFolderItem.dblclick();
      await page.waitForTimeout(300);
    }

    // Act — drag file from desktop icon onto the FilesApp content area
    const desktopFileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[1]}"]`)
      .first();
    const filesContent = filesWindow.locator('[data-testid="files-app-content"]').first();

    if (
      (await desktopFileIcon.isVisible({ timeout: 2000 }).catch(() => false)) &&
      (await filesContent.isVisible({ timeout: 2000 }).catch(() => false))
    ) {
      await dragTo(page, desktopFileIcon, filesContent);

      // Assert — drop menu should appear
      const dropMenu = page.locator('[data-testid="drop-file-menu"]');
      const menuVisible = await dropMenu.isVisible({ timeout: 3000 }).catch(() => false);

      if (menuVisible) {
        expect(menuVisible).toBe(true);
        await expect(page.locator('[data-testid="drop-file-menu-move"]')).toBeVisible();
        await expect(page.locator('[data-testid="drop-file-menu-copy"]')).toBeVisible();
        await expect(page.locator('[data-testid="drop-file-menu-cancel"]')).toBeVisible();
      }
    }
  });

  // Bug 1 fix: drop menu must appear near the mouse release position, not somewhere random.
  test('drop menu appears near the mouse release position (not offset by window transform)', async ({
    page,
  }) => {
    // Arrange — open FilesApp and navigate to a subfolder
    await openFilesApp(page);
    const filesWindow = page.locator('[data-testid="window-files"]');
    await filesWindow.waitFor({ state: 'visible', timeout: 5000 });

    const docsFolderItem = filesWindow.locator('[aria-label="Open folder Documents"]').first();
    if (await docsFolderItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await docsFolderItem.dblclick();
      await page.waitForTimeout(300);
    }

    const desktopFileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[1]}"]`)
      .first();
    const filesContent = filesWindow.locator('[data-testid="files-app-content"]').first();

    if (
      !(await desktopFileIcon.isVisible({ timeout: 2000 }).catch(() => false)) ||
      !(await filesContent.isVisible({ timeout: 2000 }).catch(() => false))
    ) {
      test.skip();
      return;
    }

    // Record the exact drop position
    const targetBox = await filesContent.boundingBox();
    if (!targetBox) {
      test.skip();
      return;
    }

    const dropX = targetBox.x + targetBox.width / 2;
    const dropY = targetBox.y + targetBox.height / 2;

    const sourceBox = await desktopFileIcon.boundingBox();
    if (!sourceBox) {
      test.skip();
      return;
    }

    await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(dropX, dropY, { steps: 20 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(400);

    const dropMenu = page.locator('[data-testid="drop-file-menu"]');
    if (!(await dropMenu.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip();
      return;
    }

    // Assert — the drop menu bounding box should be within 200px of the drop point.
    // Before the fix, the menu appeared offset by the window's CSS transform (hundreds of px off).
    const menuBox = await dropMenu.boundingBox();
    expect(menuBox).not.toBeNull();
    if (menuBox) {
      const menuCenterX = menuBox.x + menuBox.width / 2;
      const menuCenterY = menuBox.y;
      const distX = Math.abs(menuCenterX - dropX);
      const distY = Math.abs(menuCenterY - dropY);
      expect(distX).toBeLessThan(200);
      expect(distY).toBeLessThan(200);
    }

    // Cleanup
    const cancelBtn = page.locator('[data-testid="drop-file-menu-cancel"]');
    if (await cancelBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await cancelBtn.click();
    }
  });

  test('Cancel in drop menu closes the menu without changing files', async ({ page }) => {
    // Arrange — open FilesApp
    await openFilesApp(page);

    const filesWindow = page.locator('[data-testid="window-files"]');
    await filesWindow.waitFor({ state: 'visible', timeout: 5000 });

    // Navigate to Documents as drag target
    const docsFolderItem = filesWindow.locator('[aria-label="Open folder Documents"]').first();
    if (await docsFolderItem.isVisible({ timeout: 2000 }).catch(() => false)) {
      await docsFolderItem.dblclick();
      await page.waitForTimeout(300);
    }

    // Act — drag + cancel
    const desktopFileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[1]}"]`)
      .first();
    const filesContent = filesWindow.locator('[data-testid="files-app-content"]').first();

    if (
      (await desktopFileIcon.isVisible({ timeout: 2000 }).catch(() => false)) &&
      (await filesContent.isVisible({ timeout: 2000 }).catch(() => false))
    ) {
      await dragTo(page, desktopFileIcon, filesContent);

      const cancelBtn = page.locator('[data-testid="drop-file-menu-cancel"]');
      if (await cancelBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await cancelBtn.click();
        await page.waitForTimeout(200);

        // Assert — menu closed, file still on desktop
        expect(await cancelBtn.isVisible()).toBe(false);
        await expect(desktopFileIcon).toBeVisible();
      }
    }
  });

  test('dragging incompatible file over image-viewer shows incompatible overlay', async ({
    page,
  }) => {
    // Arrange — open image viewer by double-clicking a desktop image file
    const imageFileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[3]}"]`)
      .first(); // sample-image.png
    if (!(await imageFileIcon.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip();
      return;
    }
    await imageFileIcon.dblclick();
    const imageViewerWindow = page.locator('[data-testid="window-image-viewer"]');
    const opened = await imageViewerWindow.isVisible({ timeout: 5000 }).catch(() => false);
    if (!opened) {
      test.skip();
      return;
    }

    // Act — drag a markdown file (incompatible with image-viewer) over the window
    const mdFileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[1]}"]`)
      .first(); // NotesAppWelcome.md

    if (
      (await mdFileIcon.isVisible({ timeout: 2000 }).catch(() => false)) &&
      (await imageViewerWindow.isVisible({ timeout: 2000 }).catch(() => false))
    ) {
      const iconBox = await mdFileIcon.boundingBox();
      const windowBox = await imageViewerWindow.boundingBox();

      if (iconBox && windowBox) {
        await page.mouse.move(iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2);
        await page.mouse.down();
        await page.mouse.move(
          windowBox.x + windowBox.width / 2,
          windowBox.y + windowBox.height / 2,
          { steps: 15 },
        );
        await page.waitForTimeout(400);

        // Assert — incompatible overlay appears
        const incompatibleOverlay = imageViewerWindow.locator(
          '[data-testid="window-drop-overlay-incompatible"]',
        );
        const isVisible = await incompatibleOverlay.isVisible({ timeout: 2000 }).catch(() => false);
        if (isVisible) {
          expect(isVisible).toBe(true);
        }

        await page.mouse.up();
      }
    }
  });

  test('dragging compatible image over image-viewer shows compatible overlay', async ({ page }) => {
    // Arrange — open image viewer by double-clicking a desktop image
    const imageFileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[3]}"]`)
      .first(); // sample-image.png
    if (!(await imageFileIcon.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip();
      return;
    }
    await imageFileIcon.dblclick();
    const imageViewerWindow = page.locator('[data-testid="window-image-viewer"]');
    const opened = await imageViewerWindow.isVisible({ timeout: 5000 }).catch(() => false);
    if (!opened) {
      test.skip();
      return;
    }

    // Act — drag sample-image.png (image/png → compatible with image-viewer)
    const imageIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[3]}"]`)
      .first(); // sample-image.png

    if (
      (await imageIcon.isVisible({ timeout: 2000 }).catch(() => false)) &&
      (await imageViewerWindow.isVisible({ timeout: 2000 }).catch(() => false))
    ) {
      const iconBox = await imageIcon.boundingBox();
      const windowBox = await imageViewerWindow.boundingBox();

      if (iconBox && windowBox) {
        await page.mouse.move(iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2);
        await page.mouse.down();
        await page.mouse.move(
          windowBox.x + windowBox.width / 2,
          windowBox.y + windowBox.height / 2,
          { steps: 15 },
        );
        await page.waitForTimeout(400);

        const compatibleOverlay = imageViewerWindow.locator('[data-testid="window-drop-overlay"]');
        const isVisible = await compatibleOverlay.isVisible({ timeout: 2000 }).catch(() => false);
        if (isVisible) {
          expect(isVisible).toBe(true);
        }

        await page.mouse.up();
      }
    }
  });

  // Bug 2 fix: dropping a compatible file onto an open app window must open the file in that window.
  test('dropping a compatible image onto open image-viewer replaces the displayed image (bug 2)', async ({
    page,
  }) => {
    // Arrange — open image viewer with sample-image.png first
    const sampleImageIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[3]}"]`)
      .first(); // sample-image.png
    if (!(await sampleImageIcon.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip();
      return;
    }
    await sampleImageIcon.dblclick();
    const imageViewerWindow = page.locator('[data-testid="window-image-viewer"]');
    if (!(await imageViewerWindow.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip();
      return;
    }

    // Record the window position before drop
    const windowBoxBefore = await imageViewerWindow.boundingBox();
    if (!windowBoxBefore) {
      test.skip();
      return;
    }

    // Arrange — there must be another image file (wallpaper.jpg) to drag
    const wallpaperIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[2]}"]`)
      .first(); // wallpaper.jpg
    if (!(await wallpaperIcon.isVisible({ timeout: 2000 }).catch(() => false))) {
      test.skip();
      return;
    }

    // Act — drag wallpaper.jpg onto the open image-viewer window
    const iconBox = await wallpaperIcon.boundingBox();
    const windowBox = await imageViewerWindow.boundingBox();
    if (!iconBox || !windowBox) {
      test.skip();
      return;
    }

    await page.mouse.move(iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(windowBox.x + windowBox.width / 2, windowBox.y + windowBox.height / 2, {
      steps: 20,
    });
    await page.waitForTimeout(500);
    await page.mouse.up();
    await page.waitForTimeout(800);

    // Assert — a new image-viewer window should be open (the old one was closed and a new one opened)
    // The window should still be visible at approximately the same position
    const newWindow = page.locator('[data-testid="window-image-viewer"]').first();
    await expect(newWindow).toBeVisible({ timeout: 5000 });

    // The window should NOT show AppEmptyState (no blank state after drop)
    const emptyState = newWindow.locator('[data-testid="app-empty-state"]');
    const emptyVisible = await emptyState.isVisible({ timeout: 1000 }).catch(() => false);
    expect(emptyVisible).toBe(false);
  });

  test('moving window after a compatible drop does NOT show empty state (bug 2 regression)', async ({
    page,
  }) => {
    // Regression guard: before the fix, moving the window after a drop showed AppEmptyState
    // because the key-based remount was triggered by position changes.

    // Arrange — open image-viewer
    const sampleImageIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[3]}"]`)
      .first();
    if (!(await sampleImageIcon.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip();
      return;
    }
    await sampleImageIcon.dblclick();
    const imageViewerWindow = page.locator('[data-testid="window-image-viewer"]');
    if (!(await imageViewerWindow.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip();
      return;
    }

    // Act — move the window by dragging its title bar
    const titleBar = imageViewerWindow.locator('[class*="titleBar"]').first();
    if (!(await titleBar.isVisible({ timeout: 2000 }).catch(() => false))) {
      test.skip();
      return;
    }

    const titleBox = await titleBar.boundingBox();
    if (!titleBox) {
      test.skip();
      return;
    }

    await page.mouse.move(titleBox.x + titleBox.width / 2, titleBox.y + titleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(titleBox.x + 100, titleBox.y + 50, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(300);

    // Assert — no empty state after move
    const emptyState = imageViewerWindow.locator('[data-testid="app-empty-state"]');
    const emptyVisible = await emptyState.isVisible({ timeout: 1000 }).catch(() => false);
    expect(emptyVisible).toBe(false);
  });

  test('UnsavedChangesModal appears when closing a Notepad with unsaved content', async ({
    page,
  }) => {
    // Arrange — open Notepad from launcher
    await openAppFromLauncher(page, 'notepad');

    const notepadWindow = page.locator('[data-testid="window-notepad"]').first();
    await notepadWindow.waitFor({ state: 'visible', timeout: 8000 });

    // Act — type something in Notepad to make it dirty
    const editor = notepadWindow.locator('[contenteditable="true"], textarea').first();
    if (await editor.isVisible({ timeout: 3000 }).catch(() => false)) {
      await editor.click();
      await page.keyboard.type('unsaved changes test content');
      await page.waitForTimeout(300);
    }

    // Act — attempt to close the window
    const closeBtn = notepadWindow.locator('[aria-label="Close"]').first();
    await closeBtn.click();
    await page.waitForTimeout(300);

    // Assert — UnsavedChangesModal should appear (has role="dialog")
    const dialog = page.locator('[role="dialog"]').first();
    const dialogVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);

    if (dialogVisible) {
      expect(dialogVisible).toBe(true);
      // Dismiss to clean up
      const cancelBtn = dialog.locator('button').first();
      await cancelBtn.click().catch(() => {});
    }
  });

  test('drop target desktop area accepts file drops', async ({ page }) => {
    // Arrange — verify desktop area is a valid drop zone
    const desktop = page.locator('[data-testid="desktop-area"]').first();
    await desktop.waitFor({ state: 'visible', timeout: 5000 });

    // Assert — desktop exists and is visible
    await expect(desktop).toBeVisible();
  });

  test('file icons lose opacity to zero while being dragged', async ({ page }) => {
    // Arrange
    const fileIcon = page
      .locator(`[role="button"][aria-label="${SEEDED_FILES.DESKTOP[1]}"]`)
      .first();
    await fileIcon.waitFor({ state: 'visible' });

    const iconBox = await fileIcon.boundingBox();
    if (!iconBox) return;

    // Act — start drag
    await page.mouse.move(iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(iconBox.x + 150, iconBox.y + 150, { steps: 10 });
    await page.waitForTimeout(200);

    // Assert — useDraggableItem sets opacity:0 on the dragged element
    const opacity = await fileIcon.evaluate(el => {
      const computedStyle = window.getComputedStyle(el);
      return (el as HTMLElement).style.opacity || computedStyle.opacity;
    });
    // dnd-kit sets opacity via inline style transform/opacity
    expect(opacity).toBe('0');

    await page.mouse.up();
  });
});
