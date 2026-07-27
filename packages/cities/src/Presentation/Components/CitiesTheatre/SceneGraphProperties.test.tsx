/**
 * SceneGraphProperties Tests
 *
 * Verifies that SceneGraphProperties renders the correct property editors
 * for different Three.js object types (Mesh, Light, Camera, Effect).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { SceneGraphProperties } from './SceneGraphProperties';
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

// ── Object3D mocks ─────────────────────────────────────────────────────────

function mockColor(hex: number) {
  return {
    hex,
    getHexString: () => hex.toString(16).padStart(6, '0'),
    set: vi.fn(),
  };
}

function mockVector3(x = 0, y = 0, z = 0) {
  return { x, y, z };
}

function makeMesh(uuid: string, overrides: Record<string, any> = {}) {
  return {
    uuid,
    name: 'TestMesh',
    type: 'Mesh',
    visible: true,
    isMesh: true,
    position: mockVector3(100, 0, -200),
    rotation: mockVector3(0, 0, 0),
    scale: mockVector3(1, 1, 1),
    castShadow: true,
    receiveShadow: true,
    material: {
      type: 'MeshStandardMaterial',
      color: mockColor(0x888899),
      opacity: 0.8,
      transparent: false,
      needsUpdate: false,
    },
    ...overrides,
  };
}

function makeLight(uuid: string, type: string, overrides: Record<string, any> = {}) {
  return {
    uuid,
    name: type,
    type,
    visible: true,
    isLight: true,
    color: mockColor(0xffffff),
    intensity: 1.0,
    position: mockVector3(0, 10, 0),
    ...overrides,
  };
}

function makeCamera(uuid: string, overrides: Record<string, any> = {}) {
  return {
    uuid,
    name: 'Camera',
    type: 'PerspectiveCamera',
    visible: true,
    isCamera: true,
    fov: 45,
    near: 1,
    far: 1000000,
    position: mockVector3(800, 600, 800),
    ...overrides,
  };
}

function makeEffect(overrides: Record<string, any> = {}) {
  return {
    uuid: 'effect-uuid',
    name: 'SSAO',
    type: 'Group',
    visible: true,
    userData: {
      isEffect: true,
      effectType: 'SSAO',
      params: { samples: 16, radius: 0.2, intensity: 15 },
    },
    ...overrides,
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────

describe('SceneGraphProperties', () => {
  beforeEach(() => {
    useCitiesStore.setState({
      selectedObjectUuid: null,
      sceneObjectMap: {},
    } as any);
  });

  it('shows empty state when no object is selected', () => {
    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('Select an object in the Scene Graph tree')).toBeTruthy();
  });

  it('shows object name and type for a selected Mesh', () => {
    setStoreState({
      selectedObjectUuid: 'mesh-1',
      sceneObjectMap: { 'mesh-1': makeMesh('mesh-1') },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('TestMesh')).toBeTruthy();
    // Type appears as a badge (once) plus possibly in Readonly — check at least 1
    expect(screen.getAllByText('Mesh').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('mesh-1')).toBeTruthy();
  });

  it('shows transform fields for objects with position', () => {
    setStoreState({
      selectedObjectUuid: 'mesh-1',
      sceneObjectMap: {
        'mesh-1': makeMesh('mesh-1', { position: mockVector3(10, 20, 30) }),
      },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByDisplayValue('10')).toBeTruthy();
    expect(screen.getByDisplayValue('20')).toBeTruthy();
    expect(screen.getByDisplayValue('30')).toBeTruthy();
  });

  it('shows material type and opacity for Mesh objects', () => {
    setStoreState({
      selectedObjectUuid: 'mesh-1',
      sceneObjectMap: { 'mesh-1': makeMesh('mesh-1') },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('MeshStandardMaterial')).toBeTruthy();
    expect(screen.getAllByDisplayValue('0.8').length).toBeGreaterThanOrEqual(1);
  });

  it('shows shadow switches for Mesh objects', () => {
    setStoreState({
      selectedObjectUuid: 'mesh-1',
      sceneObjectMap: { 'mesh-1': makeMesh('mesh-1') },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('Cast Shadow')).toBeTruthy();
    expect(screen.getByText('Receive Shadow')).toBeTruthy();
  });

  it('shows Light section for Light objects', () => {
    setStoreState({
      selectedObjectUuid: 'light-1',
      sceneObjectMap: { 'light-1': makeLight('light-1', 'AmbientLight') },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('Light')).toBeTruthy();
    expect(screen.getAllByText('AmbientLight').length).toBeGreaterThanOrEqual(1);
  });

  it('shows Ground Color for HemisphereLight', () => {
    setStoreState({
      selectedObjectUuid: 'hemi-1',
      sceneObjectMap: {
        'hemi-1': makeLight('hemi-1', 'HemisphereLight', {
          isHemisphereLight: true,
          groundColor: mockColor(0x3a3a2e),
        }),
      },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('Ground Color')).toBeTruthy();
  });

  it('shows distance and decay for PointLight', () => {
    setStoreState({
      selectedObjectUuid: 'pt-1',
      sceneObjectMap: {
        'pt-1': makeLight('pt-1', 'PointLight', {
          isPointLight: true,
          distance: 100,
          decay: 2,
        }),
      },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('Distance')).toBeTruthy();
    expect(screen.getByText('Decay')).toBeTruthy();
  });

  it('shows shadow properties for DirectionalLight', () => {
    setStoreState({
      selectedObjectUuid: 'dir-1',
      sceneObjectMap: {
        'dir-1': makeLight('dir-1', 'DirectionalLight', {
          isDirectionalLight: true,
          castShadow: true,
          shadow: {
            bias: 0.005,
            radius: 3,
            mapSize: { x: 2048, y: 2048, set: vi.fn(), needsUpdate: false },
            map: { needsUpdate: false },
          },
        }),
      },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getByText('Shadow')).toBeTruthy();
    expect(screen.getByText('Bias')).toBeTruthy();
    expect(screen.getByText('Radius')).toBeTruthy();
    expect(screen.getByText('Map Size')).toBeTruthy();
  });

  it('shows FOV, Near, Far for Camera objects', () => {
    setStoreState({
      selectedObjectUuid: 'cam-1',
      sceneObjectMap: { 'cam-1': makeCamera('cam-1') },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getAllByDisplayValue('45').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByDisplayValue('1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByDisplayValue('1000000').length).toBeGreaterThanOrEqual(1);
  });

  it('shows effect info for effect groups', () => {
    setStoreState({
      selectedObjectUuid: 'effect-uuid',
      sceneObjectMap: { 'effect-uuid': makeEffect() },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );
    expect(screen.getAllByText('SSAO').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Samples')).toBeTruthy();
  });

  it('editing name mutates the Object3D directly', () => {
    const obj = makeMesh('mesh-1');
    setStoreState({
      selectedObjectUuid: 'mesh-1',
      sceneObjectMap: { 'mesh-1': obj },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );

    const nameInput = screen.getByDisplayValue('TestMesh');
    fireEvent.change(nameInput, { target: { value: 'RenamedMesh' } });
    expect(obj.name).toBe('RenamedMesh');
  });

  it('visibility toggle mutates the Object3D', () => {
    const obj = makeMesh('mesh-1');
    setStoreState({
      selectedObjectUuid: 'mesh-1',
      sceneObjectMap: { 'mesh-1': obj },
    });

    render(
      <Wrapper>
        <SceneGraphProperties />
      </Wrapper>,
    );

    // Click the eye icon button (first ActionIcon in the header, shows 👁)
    const eyeButtons = screen.getAllByRole('button');
    // First button is the visibility toggle
    fireEvent.click(eyeButtons[0]);
    expect(obj.visible).toBe(false);
  });
});
