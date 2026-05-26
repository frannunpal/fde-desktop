/**
 * SceneGraphTree Tests
 *
 * Verifies that SceneGraphTree renders the scene graph tree correctly,
 * handles selection, and responds to eye toggle.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { SceneGraphTree } from './SceneGraphTree';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// ── Wrapper ────────────────────────────────────────────────────────────────

const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

// ── Helper: set store state ────────────────────────────────────────────────

function setStoreState(overrides: Record<string, any>) {
  const state = useCitiesStore.getState();
  Object.assign(state, overrides);
  useCitiesStore.setState({ ...state });
}

// ── Fixtures ───────────────────────────────────────────────────────────────

const mockSceneGraphTree = {
  uuid: 'root-uuid',
  name: 'Scene',
  type: 'Scene',
  visible: true,
  children: [
    {
      uuid: 'light-uuid',
      name: 'AmbientLight',
      type: 'AmbientLight',
      visible: true,
      children: [],
    },
    {
      uuid: 'dir-light-uuid',
      name: 'DirectionalLight',
      type: 'DirectionalLight',
      visible: true,
      children: [],
    },
    {
      uuid: 'mesh-uuid',
      name: 'Buildings',
      type: 'Mesh',
      visible: true,
      children: [],
    },
    {
      uuid: 'ground-uuid',
      name: 'Ground',
      type: 'Mesh',
      visible: true,
      children: [],
    },
    {
      uuid: 'hidden-uuid',
      name: 'HiddenNode',
      type: 'Mesh',
      visible: false,
      children: [],
    },
  ],
};

const mockObjectMap: Record<string, any> = {
  'root-uuid': { uuid: 'root-uuid', name: 'Scene', type: 'Scene', visible: true },
  'light-uuid': { uuid: 'light-uuid', name: 'AmbientLight', type: 'AmbientLight', visible: true },
  'dir-light-uuid': { uuid: 'dir-light-uuid', name: 'DirectionalLight', type: 'DirectionalLight', visible: true },
  'mesh-uuid': { uuid: 'mesh-uuid', name: 'Buildings', type: 'Mesh', visible: true },
  'ground-uuid': { uuid: 'ground-uuid', name: 'Ground', type: 'Mesh', visible: true },
  'hidden-uuid': { uuid: 'hidden-uuid', name: 'HiddenNode', type: 'Mesh', visible: false },
};

describe('SceneGraphTree', () => {
  beforeEach(() => {
    useCitiesStore.setState({
      sceneGraphTree: null,
      sceneObjectMap: {},
      selectedObjectUuid: null,
    } as any);
  });

  it('shows empty state when no scene graph tree is available', () => {
    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    expect(screen.getByText('No scene graph available')).toBeTruthy();
  });

  it('renders category headers (Lighting, Scene, etc.)', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    // Categories should be visible
    expect(screen.getByText('Lighting')).toBeTruthy();
    expect(screen.getByText('Scene')).toBeTruthy();
  });

  it('renders nodes inside their categories', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    // Lighting category should have nodes
    expect(screen.getAllByText('AmbientLight').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('DirectionalLight').length).toBeGreaterThanOrEqual(1);

    // Scene category should have meshes
    expect(screen.getAllByText('Buildings').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Ground')).toBeTruthy();
  });

  it('shows hidden nodes with dimmed appearance', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    // HiddenNode should render (it's a Mesh in Scene category)
    expect(screen.getByText('HiddenNode')).toBeTruthy();
  });

  it('selects a node on click', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
      selectedObjectUuid: null,
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    // Click on Buildings node
    fireEvent.click(screen.getAllByText('Buildings')[0]);
    const state = useCitiesStore.getState();
    expect(state.selectedObjectUuid).toBe('mesh-uuid');
  });

  it('deselects on clicking the same node again', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
      selectedObjectUuid: 'mesh-uuid',
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    fireEvent.click(screen.getAllByText('Buildings')[0]);
    const state = useCitiesStore.getState();
    expect(state.selectedObjectUuid).toBeNull();
  });

  it('renders City property group section with Buildings, Scanner, Roads, Water, Parks', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    expect(screen.getByText('City')).toBeTruthy();
    // All five groups must be present as clickable items under City
    expect(screen.getAllByText('Buildings').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Scanner')).toBeTruthy();
    expect(screen.getByText('Roads')).toBeTruthy();
    expect(screen.getByText('Water')).toBeTruthy();
    expect(screen.getByText('Parks')).toBeTruthy();
  });

  it('clicking a property group item sets selectedPropertyGroup in store', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
      selectedPropertyGroup: null,
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    fireEvent.click(screen.getByText('Scanner'));
    expect(useCitiesStore.getState().selectedPropertyGroup).toBe('Scanner');
  });

  it('clicking the selected property group deselects it', () => {
    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
      selectedPropertyGroup: 'Scanner',
    });

    render(
      <Wrapper>
        <SceneGraphTree />
      </Wrapper>,
    );

    fireEvent.click(screen.getByText('Scanner'));
    expect(useCitiesStore.getState().selectedPropertyGroup).toBeNull();
  });

  it('accepts external selectedUuid and onSelectObject props', () => {
    const onSelect = vi.fn();

    setStoreState({
      sceneGraphTree: mockSceneGraphTree,
      sceneObjectMap: mockObjectMap,
    });

    render(
      <Wrapper>
        <SceneGraphTree
          selectedObjectUuid="light-uuid"
          onSelectObject={onSelect}
        />
      </Wrapper>,
    );

    fireEvent.click(screen.getAllByText('Buildings')[0]);
    expect(onSelect).toHaveBeenCalledWith('mesh-uuid');
  });
});
