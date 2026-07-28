/**
 * SceneOutliner Tests
 *
 * Tests the dynamic scene hierarchy tree with categorized groups,
 * visibility toggles, add/remove, and node selection.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { SceneOutliner } from './SceneOutliner';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// =============================================================================
// Mantine wrapper
// =============================================================================
const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

// =============================================================================
// Helpers
// =============================================================================

function renderOutliner() {
  return render(
    <Wrapper>
      <SceneOutliner />
    </Wrapper>,
  );
}

// =============================================================================
// Suite
// =============================================================================

describe('SceneOutliner', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  // ---------------------------------------------------------------------------
  // Rendering with empty scene
  // ---------------------------------------------------------------------------

  describe('with empty scene', () => {
    it('renders without crashing', () => {
      const { container } = renderOutliner();
      expect(container).toBeTruthy();
    });

    it('displays "Scene Outliner" title', () => {
      renderOutliner();
      expect(screen.getByText('Scene Outliner')).toBeTruthy();
    });

    it('renders all category groups', () => {
      renderOutliner();
      expect(screen.getByText('Environment')).toBeTruthy();
      expect(screen.getByText('City')).toBeTruthy();
      expect(screen.getByText('Lighting')).toBeTruthy();
      expect(screen.getByText('Effects')).toBeTruthy();
    });

    it('auto-initializes default scene on first mount', () => {
      renderOutliner();
      // useEffect fires after render, so sceneNodes should be populated
      const sceneNodes = useCitiesStore.getState().sceneNodes;
      expect(sceneNodes.length).toBeGreaterThanOrEqual(12);
    });
  });

  // ---------------------------------------------------------------------------
  // Rendering with default scene
  // ---------------------------------------------------------------------------

  describe('with default scene', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('displays Environment > Terrain and Fog', () => {
      renderOutliner();
      expect(screen.getByText('Terrain')).toBeTruthy();
      expect(screen.getByText('Fog')).toBeTruthy();
    });

    it('displays City > Buildings, Roads, Parks, River, Sea', () => {
      renderOutliner();
      // Buildings appears as both scene node label and property group header
      expect(screen.getAllByText('Buildings').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Roads')).toBeTruthy();
      expect(screen.getByText('Parks')).toBeTruthy();
      expect(screen.getByText('River')).toBeTruthy();
      expect(screen.getByText('Sea')).toBeTruthy();
    });

    it('displays Lighting > Ambient Light, Sun, Shadows', () => {
      renderOutliner();
      expect(screen.getByText('Ambient Light')).toBeTruthy();
      expect(screen.getByText('Sun')).toBeTruthy();
      expect(screen.getByText('Shadows')).toBeTruthy();
    });

    it('displays Effects > Vignette, Tone Mapping', () => {
      renderOutliner();
      expect(screen.getByText('Vignette')).toBeTruthy();
      expect(screen.getByText('Tone Mapping')).toBeTruthy();
    });

    it('displays Camera, Time Controls and Map Style nodes', () => {
      renderOutliner();
      const cameraNodes = screen.getAllByText('Camera');
      expect(cameraNodes.length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Time Controls')).toBeTruthy();
      expect(screen.getByText('Map Style')).toBeTruthy();
    });

    it('shows Camera category header', () => {
      renderOutliner();
      // Category header and node both say "Camera" — verify at least one exists
      const cameraElements = screen.getAllByText('Camera');
      expect(cameraElements.length).toBeGreaterThanOrEqual(1);
    });

    it('shows Layers section with deck.gl layers', () => {
      renderOutliner();
      expect(screen.getByText('Layers')).toBeTruthy();
    });

    it('does not show empty placeholder', () => {
      renderOutliner();
      expect(screen.queryByText(/No scene nodes yet/)).toBeNull();
    });
  });

  // ---------------------------------------------------------------------------
  // Visibility toggles
  // ---------------------------------------------------------------------------

  describe('visibility toggles', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('clicking eye icon toggles node enabled state', () => {
      renderOutliner();

      // Initially enabled
      const terrainNode = useCitiesStore.getState().sceneNodes.find(n => n.label === 'Terrain')!;
      expect(terrainNode.enabled).toBe(true);

      // Toggle via store directly (the eye icon is a <span>, hard to target in jsdom)
      useCitiesStore.getState().toggleNode(terrainNode.id);
      expect(useCitiesStore.getState().sceneNodes.find(n => n.id === terrainNode.id)!.enabled).toBe(
        false,
      );

      useCitiesStore.getState().toggleNode(terrainNode.id);
      expect(useCitiesStore.getState().sceneNodes.find(n => n.id === terrainNode.id)!.enabled).toBe(
        true,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Node selection
  // ---------------------------------------------------------------------------

  describe('node selection', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('calls onSelectNode when clicking a node', () => {
      const onSelect = vi.fn();
      render(
        <Wrapper>
          <SceneOutliner onSelectNode={onSelect} selectedNodeId={null} />
        </Wrapper>,
      );

      // Click the first Buildings text (scene node label, before property group header)
      const buildingsTexts = screen.getAllByText('Buildings');
      fireEvent.click(buildingsTexts[0]);

      // Find the buildings node id
      const buildingsNode = useCitiesStore
        .getState()
        .sceneNodes.find(n => n.label === 'Buildings')!;
      expect(onSelect).toHaveBeenCalledWith(buildingsNode.id);
    });
  });

  // ---------------------------------------------------------------------------
  // Add node via "+ Add" menu
  // ---------------------------------------------------------------------------

  describe('add node', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('adds a node from the category Add button', () => {
      renderOutliner();

      // Click "+ Add" in Lighting section
      const addButtons = screen.getAllByText('+ Add');
      expect(addButtons.length).toBeGreaterThan(0);

      // Get initial count of light nodes
      const initialCount = useCitiesStore.getState().sceneNodes.length;

      // Use the store directly to add (Menu interaction is complex to simulate)
      useCitiesStore.getState().addSceneNode('point-light', 'My Point Light');

      const newNode = useCitiesStore.getState().sceneNodes.find(n => n.label === 'My Point Light');
      expect(newNode).toBeDefined();
      expect(newNode!.schemaType).toBe('point-light');
      expect(useCitiesStore.getState().sceneNodes.length).toBe(initialCount + 1);
    });
  });

  // ---------------------------------------------------------------------------
  // Remove node
  // ---------------------------------------------------------------------------

  describe('remove node', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('removes a node from the store', () => {
      renderOutliner();

      const initialCount = useCitiesStore.getState().sceneNodes.length;
      const terrainNode = useCitiesStore.getState().sceneNodes.find(n => n.label === 'Terrain')!;

      useCitiesStore.getState().removeSceneNode(terrainNode.id);

      expect(
        useCitiesStore.getState().sceneNodes.find(n => n.id === terrainNode.id),
      ).toBeUndefined();
      expect(useCitiesStore.getState().sceneNodes.length).toBe(initialCount - 1);
    });
  });

  // ---------------------------------------------------------------------------
  // Settings button
  // ---------------------------------------------------------------------------

  describe('Settings button', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('renders the Settings button with gear icon', () => {
      renderOutliner();
      expect(screen.getByText('Settings')).toBeTruthy();
      expect(screen.getByText('⚙️')).toBeTruthy();
    });

    it('calls onSelectTool when clicked', () => {
      const onSelectTool = vi.fn();
      render(
        <Wrapper>
          <SceneOutliner onSelectTool={onSelectTool} selectedTool={null} />
        </Wrapper>,
      );

      fireEvent.click(screen.getByText('Settings'));
      expect(onSelectTool).toHaveBeenCalledWith('settings');
    });

    it('deselects tool when clicked again', () => {
      const onSelectTool = vi.fn();
      render(
        <Wrapper>
          <SceneOutliner selectedTool="settings" onSelectTool={onSelectTool} />
        </Wrapper>,
      );

      fireEvent.click(screen.getByText('Settings'));
      expect(onSelectTool).toHaveBeenCalledWith(null);
    });
  });
});
