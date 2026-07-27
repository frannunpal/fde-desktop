/**
 * Verify sceneNode lookup works with the current createDefaultScene
 */
import { describe, it, expect } from 'vitest';
import { useCitiesStore } from './citiesStore';

describe('sceneNode lookup after createDefaultScene', () => {
  it('finds shadow-settings node after createDefaultScene', () => {
    const store = useCitiesStore.getState();
    store.createDefaultScene();
    const nodes = useCitiesStore.getState().sceneNodes;

    const shadowNode = nodes.find(n => n.schemaType === 'shadow-settings');
    expect(shadowNode).toBeDefined();
    expect(shadowNode!.values.enabled).toBe(true);
    expect(shadowNode!.enabled).toBe(true);

    // After toggling node-level enabled
    store.toggleNode(shadowNode!.id);
    const toggled = useCitiesStore.getState().sceneNodes.find(n => n.id === shadowNode!.id);
    expect(toggled!.enabled).toBe(false);
    expect(toggled!.values.enabled).toBe(true); // property unchanged

    // After updating property
    store.updateNodeProperty(shadowNode!.id, 'enabled', false);
    const updated = useCitiesStore.getState().sceneNodes.find(n => n.id === shadowNode!.id);
    expect(updated!.values.enabled).toBe(false);
  });

  it('createDefaultScene creates all 15 expected node types', () => {
    const store = useCitiesStore.getState();
    store.reset();
    store.createDefaultScene();
    const nodes = useCitiesStore.getState().sceneNodes;

    const expectedTypes = [
      'terrain',
      'fog',
      'building-mesh',
      'road-mesh',
      'park-mesh',
      'river-mesh',
      'sea-mesh',
      'ambient-light',
      'directional-light',
      'vignette',
      'tone-mapping',
      'shadow-settings',
      'camera',
      'time-controls',
      'map-style',
    ];

    for (const type of expectedTypes) {
      const node = nodes.find(n => n.schemaType === type);
      expect(node).toBeDefined(`Missing node type: ${type}`);
      expect(node!.enabled).toBe(true);
    }
  });
});
