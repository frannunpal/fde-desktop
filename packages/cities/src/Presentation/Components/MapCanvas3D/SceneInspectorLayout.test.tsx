/**
 * SceneInspectorLayout tests
 *
 * Verifies:
 *  - Pass-through mode: when showTheatreEditor=false, no inspector panels are rendered
 *  - Active mode: when showTheatreEditor=true + viewMode='3d', both columns appear
 *  - BBox/Wire toggles call the correct store setters
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { SceneInspectorLayout } from './SceneInspectorLayout';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { act } from 'react';

const renderWithMantine = (ui: React.ReactNode) =>
  render(<MantineProvider>{ui}</MantineProvider>);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const setEditorActive = () =>
  act(() => {
    useCitiesStore.getState().setShowTheatreEditor(true);
    useCitiesStore.getState().setViewMode('3d');
  });

const setEditorInactive = () =>
  act(() => {
    useCitiesStore.getState().setShowTheatreEditor(false);
  });

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('SceneInspectorLayout', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().reset();
    });
  });

  describe('pass-through mode (editor OFF)', () => {
    it('renders children without inspector panels', () => {
      renderWithMantine(
        <SceneInspectorLayout>
          <div data-testid="canvas-content">canvas</div>
        </SceneInspectorLayout>,
      );

      expect(screen.getByTestId('canvas-content')).toBeTruthy();
      expect(screen.queryByTestId('scene-inspector-layout')).toBeNull();
      expect(screen.queryByTestId('scene-hierarchy-panel')).toBeNull();
      expect(screen.queryByTestId('scene-inspector-panel')).toBeNull();
    });

    it('does not render inspector panels when viewMode is 2d even if editor is toggled', () => {
      act(() => {
        useCitiesStore.getState().setShowTheatreEditor(true);
        useCitiesStore.getState().setViewMode('2d');
      });

      renderWithMantine(
        <SceneInspectorLayout>
          <div data-testid="canvas-content">canvas</div>
        </SceneInspectorLayout>,
      );

      expect(screen.getByTestId('canvas-content')).toBeTruthy();
      expect(screen.queryByTestId('scene-inspector-layout')).toBeNull();
    });
  });

  describe('active mode (editor ON + 3d view)', () => {
    it('renders hierarchy and inspector panels', async () => {
      await setEditorActive();

      renderWithMantine(
        <SceneInspectorLayout>
          <div data-testid="canvas-content">canvas</div>
        </SceneInspectorLayout>,
      );

      expect(screen.getByTestId('scene-inspector-layout')).toBeTruthy();
      expect(screen.getByTestId('scene-hierarchy-panel')).toBeTruthy();
      expect(screen.getByTestId('scene-inspector-panel')).toBeTruthy();
    });

    it('still renders children (canvas is never unmounted)', async () => {
      await setEditorActive();

      renderWithMantine(
        <SceneInspectorLayout>
          <div data-testid="canvas-content">canvas</div>
        </SceneInspectorLayout>,
      );

      expect(screen.getByTestId('canvas-content')).toBeTruthy();
    });

    it('BBox button toggles showBoundingBox in citiesStore', async () => {
      await setEditorActive();

      renderWithMantine(
        <SceneInspectorLayout>
          <div>canvas</div>
        </SceneInspectorLayout>,
      );

      const bboxBtn = screen.getByRole('button', { name: /bbox/i });
      // Default is 1 (BBox ON by default in DEFAULT_STATE)
      expect(useCitiesStore.getState().showBoundingBox).toBe(1);

      await act(async () => { fireEvent.click(bboxBtn); });
      expect(useCitiesStore.getState().showBoundingBox).toBe(0);

      await act(async () => { fireEvent.click(bboxBtn); });
      expect(useCitiesStore.getState().showBoundingBox).toBe(1);
    });

    it('Wire button toggles showWireframe in citiesStore', async () => {
      await setEditorActive();

      renderWithMantine(
        <SceneInspectorLayout>
          <div>canvas</div>
        </SceneInspectorLayout>,
      );

      const wireBtn = screen.getByRole('button', { name: /wire/i });
      expect(useCitiesStore.getState().showWireframe).toBe(0);

      fireEvent.click(wireBtn);
      expect(useCitiesStore.getState().showWireframe).toBe(1);
    });
  });
});
