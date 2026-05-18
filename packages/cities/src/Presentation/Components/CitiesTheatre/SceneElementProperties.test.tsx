/**
 * SceneElementProperties Tests
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { SceneElementProperties } from './SceneElementProperties';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

function renderProperties(nodeId: string | null) {
  return render(
    <Wrapper>
      <SceneElementProperties nodeId={nodeId} />
    </Wrapper>,
  );
}

describe('SceneElementProperties', () => {
  beforeEach(() => {
    useCitiesStore.getState().reset();
  });

  describe('with no selection', () => {
    it('shows placeholder', () => {
      renderProperties(null);
      expect(screen.getByText(/Select an element/)).toBeTruthy();
    });

    it('renders without crashing', () => {
      const { container } = renderProperties(null);
      expect(container).toBeTruthy();
    });
  });

  describe('with a selected node', () => {
    beforeEach(() => {
      useCitiesStore.getState().createDefaultScene();
    });

    it('shows the node label and icon', () => {
      const fog = useCitiesStore.getState().sceneNodes.find(n => n.schemaType === 'fog')!;
      renderProperties(fog.id);
      expect(screen.getByText('Fog')).toBeTruthy();
      expect(screen.getByText('fog · environment')).toBeTruthy();
    });

    it('renders number properties as Slider + NumberInput', () => {
      const fog = useCitiesStore.getState().sceneNodes.find(n => n.schemaType === 'fog')!;
      renderProperties(fog.id);
      // Fog density is a number property
      expect(screen.getByText('Density')).toBeTruthy();
      // Fog near and far
      expect(screen.getByText('Near')).toBeTruthy();
      expect(screen.getByText('Far')).toBeTruthy();
    });

    it('renders boolean as Switch', () => {
      const fog = useCitiesStore.getState().sceneNodes.find(n => n.schemaType === 'fog')!;
      renderProperties(fog.id);
      expect(screen.getByText('Enabled')).toBeTruthy();
    });

    it('renders color as ColorInput', () => {
      const fog = useCitiesStore.getState().sceneNodes.find(n => n.schemaType === 'fog')!;
      renderProperties(fog.id);
      expect(screen.getByText('Color')).toBeTruthy();
    });

    it('updates a property via the store', () => {
      const fog = useCitiesStore.getState().sceneNodes.find(n => n.schemaType === 'fog')!;
      renderProperties(fog.id);

      // Toggle enabled switch
      expect(fog.values.enabled).toBe(true);
      useCitiesStore.getState().updateNodeProperty(fog.id, 'enabled', false);
      const updated = useCitiesStore.getState().sceneNodes.find(n => n.id === fog.id)!;
      expect(updated.values.enabled).toBe(false);
    });

    it('displays custom shader editor for mesh nodes', () => {
      const buildings = useCitiesStore
        .getState()
        .sceneNodes.find(n => n.schemaType === 'building-mesh')!;
      renderProperties(buildings.id);
      expect(screen.getByText('Insert Custom Code (GLSL)')).toBeTruthy();
      expect(screen.getByText(/fs:DECKGL_FILTER_COLOR/)).toBeTruthy();
    });
  });

  describe('ambient-light properties', () => {
    beforeEach(() => {
      useCitiesStore.getState().addSceneNode('ambient-light', 'Ambient');
    });

    it('shows color and intensity controls', () => {
      const ambient = useCitiesStore.getState().sceneNodes[0];
      renderProperties(ambient.id);
      expect(screen.getByText('Color')).toBeTruthy();
      expect(screen.getByText('Intensity')).toBeTruthy();
    });
  });

  describe('directional-light properties', () => {
    beforeEach(() => {
      useCitiesStore.getState().addSceneNode('directional-light', 'Sun');
    });

    it('shows all directional light controls', () => {
      const sun = useCitiesStore.getState().sceneNodes[0];
      renderProperties(sun.id);
      expect(screen.getByText('Color')).toBeTruthy();
      expect(screen.getByText('Intensity')).toBeTruthy();
      expect(screen.getByText('Dir X')).toBeTruthy();
      expect(screen.getByText('Dir Y')).toBeTruthy();
      expect(screen.getByText('Dir Z')).toBeTruthy();
      expect(screen.getByText(/Cast Shadows/)).toBeTruthy();
      expect(screen.getByText(/Shadow Bias/)).toBeTruthy();
    });
  });

  describe('shadow-settings properties', () => {
    beforeEach(() => {
      useCitiesStore.getState().addSceneNode('shadow-settings', 'Shadows');
    });

    it('shows bias slider', () => {
      const shadows = useCitiesStore.getState().sceneNodes[0];
      renderProperties(shadows.id);
      expect(screen.getByText('Depth Bias')).toBeTruthy();
    });
  });

  describe('custom-geojson properties', () => {
    beforeEach(() => {
      useCitiesStore.getState().addSceneNode('custom-geojson', 'Custom Layer');
    });

    it('shows text input for URL', () => {
      const custom = useCitiesStore.getState().sceneNodes[0];
      renderProperties(custom.id);
      expect(screen.getByText('GeoJSON URL')).toBeTruthy();
    });
  });
});
