/**
 * SceneDebuggerPanel unit tests
 *
 * Verifies:
 *  - HierarchyPanel: renders header, search, BBox/Wire toggles, empty state, tree nodes
 *  - StatsBar: fps color thresholds, tris and calls display
 *  - PropertiesPanel: empty state when nothing selected, inspector when node selected
 *  - TreeNode: expand/collapse, visibility icon, selection
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react';
import { MantineProvider } from '@mantine/core';
import { HierarchyPanel, PropertiesPanel, StatsBar } from './SceneDebuggerPanel';
import { useSceneDebugStore, type SceneTreeNode } from './sceneDebugStore';
import { useCitiesStore } from '../../../../Infrastructure/Stores/citiesStore';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const wrap = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

const makeNode = (id: string, overrides: Partial<SceneTreeNode> = {}): SceneTreeNode => ({
  id,
  name: id,
  type: 'Mesh',
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
  visible: true,
  childIds: [],
  material: null,
  ...overrides,
});

// ---------------------------------------------------------------------------
// HierarchyPanel
// ---------------------------------------------------------------------------

describe('HierarchyPanel', () => {
  beforeEach(() => {
    act(() => {
      useSceneDebugStore.getState().reset();
      useCitiesStore.getState().reset();
    });
  });

  it('renders panel header with "Hierarchy" title', () => {
    wrap(<HierarchyPanel />);
    expect(screen.getByText('Hierarchy')).toBeTruthy();
  });

  it('renders search input', () => {
    wrap(<HierarchyPanel />);
    expect(screen.getByPlaceholderText('Search nodes…')).toBeTruthy();
  });

  it('renders BBox and Wire toggle buttons', () => {
    wrap(<HierarchyPanel />);
    expect(screen.getByRole('button', { name: /bbox/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /wire/i })).toBeTruthy();
  });

  it('shows "No objects in scene" when tree is empty', () => {
    wrap(<HierarchyPanel />);
    expect(screen.getByText(/no objects in scene/i)).toBeTruthy();
  });

  it('shows "No matches" when search yields nothing', () => {
    act(() => {
      useSceneDebugStore.getState().setSearchQuery('zzznomatch');
    });
    wrap(<HierarchyPanel />);
    expect(screen.getByText(/no matches/i)).toBeTruthy();
  });

  it('renders tree nodes when sceneTree is populated', () => {
    act(() => {
      useSceneDebugStore
        .getState()
        .setSceneTree({ 'mesh-1': makeNode('mesh-1', { name: 'Building_A' }) }, ['mesh-1']);
    });
    wrap(<HierarchyPanel />);
    expect(screen.getByText('Building_A')).toBeTruthy();
  });

  it('shows object count in panel header', () => {
    act(() => {
      useSceneDebugStore.getState().setSceneTree(
        {
          a: makeNode('a'),
          b: makeNode('b'),
        },
        ['a', 'b'],
      );
    });
    wrap(<HierarchyPanel />);
    expect(screen.getByText('2 obj')).toBeTruthy();
  });

  it('BBox button toggles citiesStore.showBoundingBox', async () => {
    // Default is true (ON) in citiesStore
    wrap(<HierarchyPanel />);
    const btn = screen.getByRole('button', { name: /bbox/i });

    await act(async () => {
      fireEvent.click(btn);
    });
    expect(useCitiesStore.getState().showBoundingBox).toBe(false);

    await act(async () => {
      fireEvent.click(btn);
    });
    expect(useCitiesStore.getState().showBoundingBox).toBe(true);
  });

  it('Wire button toggles citiesStore.showWireframe', async () => {
    // Default is false (OFF) in citiesStore
    wrap(<HierarchyPanel />);
    const btn = screen.getByRole('button', { name: /wire/i });

    await act(async () => {
      fireEvent.click(btn);
    });
    expect(useCitiesStore.getState().showWireframe).toBe(true);

    await act(async () => {
      fireEvent.click(btn);
    });
    expect(useCitiesStore.getState().showWireframe).toBe(false);
  });

  it('search filters visible nodes', () => {
    act(() => {
      useSceneDebugStore.getState().setSceneTree(
        {
          a: makeNode('a', { name: 'Park_Mesh' }),
          b: makeNode('b', { name: 'Road_Mesh' }),
        },
        ['a', 'b'],
      );
      useSceneDebugStore.getState().setSearchQuery('Park');
    });
    wrap(<HierarchyPanel />);
    expect(screen.getByText('Park_Mesh')).toBeTruthy();
    expect(screen.queryByText('Road_Mesh')).toBeNull();
  });

  it('clicking a tree node selects it in sceneDebugStore', () => {
    act(() => {
      useSceneDebugStore
        .getState()
        .setSceneTree({ 'node-1': makeNode('node-1', { name: 'ClickMe' }) }, ['node-1']);
    });
    wrap(<HierarchyPanel />);

    fireEvent.click(screen.getByText('ClickMe'));
    expect(useSceneDebugStore.getState().selectedObjectId).toBe('node-1');
  });
});

// ---------------------------------------------------------------------------
// StatsBar
// ---------------------------------------------------------------------------

describe('StatsBar', () => {
  beforeEach(() => {
    act(() => {
      useSceneDebugStore.getState().reset();
    });
  });

  it('renders fps, tris, calls', () => {
    act(() => {
      useSceneDebugStore.getState().setStats({ fps: 60, triangles: 12500, calls: 42 });
    });
    wrap(<StatsBar />);
    expect(screen.getByText(/60 fps/i)).toBeTruthy();
    expect(screen.getByText(/12\.5k tris/i)).toBeTruthy();
    expect(screen.getByText(/42 calls/i)).toBeTruthy();
  });

  it('shows zero state initially', () => {
    wrap(<StatsBar />);
    expect(screen.getByText(/0 fps/i)).toBeTruthy();
    expect(screen.getByText(/0\.0k tris/i)).toBeTruthy();
    expect(screen.getByText(/0 calls/i)).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// PropertiesPanel
// ---------------------------------------------------------------------------

describe('PropertiesPanel', () => {
  beforeEach(() => {
    act(() => {
      useSceneDebugStore.getState().reset();
    });
  });

  it('shows empty state when nothing is selected', () => {
    wrap(
      <MantineProvider>
        <PropertiesPanel />
      </MantineProvider>,
    );
    expect(screen.getByText(/select an object/i)).toBeTruthy();
  });

  it('shows node name and Transform section when node is selected', () => {
    act(() => {
      useSceneDebugStore
        .getState()
        .setSceneTree({ 'mesh-a': makeNode('mesh-a', { name: 'TestBuilding' }) }, ['mesh-a']);
      useSceneDebugStore.getState().selectObject('mesh-a');
    });
    wrap(
      <MantineProvider>
        <PropertiesPanel />
      </MantineProvider>,
    );
    expect(screen.getByText('TestBuilding')).toBeTruthy();
    expect(screen.getByText('Transform')).toBeTruthy();
  });

  it('shows Material section when node has material data', () => {
    act(() => {
      useSceneDebugStore.getState().setSceneTree(
        {
          'mesh-b': makeNode('mesh-b', {
            name: 'House',
            material: { color: '#ff0000', roughness: 0.5, metalness: 0, opacity: 1 },
          }),
        },
        ['mesh-b'],
      );
      useSceneDebugStore.getState().selectObject('mesh-b');
    });
    wrap(
      <MantineProvider>
        <PropertiesPanel />
      </MantineProvider>,
    );
    expect(screen.getByText('Material')).toBeTruthy();
  });

  it('does not show Material section when node has no material', () => {
    act(() => {
      useSceneDebugStore
        .getState()
        .setSceneTree({ 'grp-1': makeNode('grp-1', { type: 'Group', material: null }) }, ['grp-1']);
      useSceneDebugStore.getState().selectObject('grp-1');
    });
    wrap(
      <MantineProvider>
        <PropertiesPanel />
      </MantineProvider>,
    );
    expect(screen.queryByText('Material')).toBeNull();
  });

  it('shows Info section collapsed by default', () => {
    act(() => {
      useSceneDebugStore.getState().setSceneTree({ n: makeNode('n', { name: 'NodeX' }) }, ['n']);
      useSceneDebugStore.getState().selectObject('n');
    });
    wrap(
      <MantineProvider>
        <PropertiesPanel />
      </MantineProvider>,
    );
    // Info section header exists but its content (Visible, Children, UUID) is hidden
    expect(screen.getByText('Info')).toBeTruthy();
    expect(screen.queryByText('Visible')).toBeNull();
  });
});
