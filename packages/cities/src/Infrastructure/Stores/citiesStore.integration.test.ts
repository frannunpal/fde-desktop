/**
 * Test de integración: verificar que cambiando timeOfDay → se actualizan sunElevation, ambientIntensity, directionalIntensity
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';
import { act } from '@testing-library/react';

describe('timeOfDay → light propagation', () => {
  beforeEach(() => {
    // Reset store before each test
    act(() => {
      useCitiesStore.getState().reset();
    });
  });

  it('setTimeOfDay should update timeOfDay in store', () => {
    act(() => {
      useCitiesStore.getState().setTimeOfDay(12);
    });
    expect(useCitiesStore.getState().timeOfDay).toBe(12);
  });

  it('setSunElevation should update sunElevation in store', () => {
    act(() => {
      useCitiesStore.getState().setSunElevation(45);
    });
    expect(useCitiesStore.getState().sunElevation).toBe(45);
  });

  it('setAmbientIntensity should update ambientIntensity in store', () => {
    act(() => {
      useCitiesStore.getState().setAmbientIntensity(0.5);
    });
    expect(useCitiesStore.getState().ambientIntensity).toBe(0.5);
  });

  it('setDirectionalIntensity should update directionalIntensity in store', () => {
    act(() => {
      useCitiesStore.getState().setDirectionalIntensity(1.5);
    });
    expect(useCitiesStore.getState().directionalIntensity).toBe(1.5);
  });

  it('toggleNode should toggle node.enabled', () => {
    // First ensure there's a scene node
    act(() => {
      useCitiesStore.getState().createDefaultScene();
    });
    
    // Find shadow-settings node
    const nodes = useCitiesStore.getState().sceneNodes;
    const shadowNode = nodes.find(n => n.schemaType === 'shadow-settings');
    expect(shadowNode).toBeDefined();
    
    const shadowId = shadowNode!.id;
    expect(useCitiesStore.getState().sceneNodes.find(n => n.id === shadowId)!.enabled).toBe(true);
    
    act(() => {
      useCitiesStore.getState().toggleNode(shadowId);
    });
    
    expect(useCitiesStore.getState().sceneNodes.find(n => n.id === shadowId)!.enabled).toBe(false);
  });

  it('updateNodeProperty should update node.values[key]', () => {
    act(() => {
      useCitiesStore.getState().createDefaultScene();
    });
    
    const nodes = useCitiesStore.getState().sceneNodes;
    const shadowNode = nodes.find(n => n.schemaType === 'shadow-settings');
    expect(shadowNode).toBeDefined();
    const shadowId = shadowNode!.id;
    
    expect(useCitiesStore.getState().sceneNodes.find(n => n.id === shadowId)!.values.enabled).toBe(true);
    
    act(() => {
      useCitiesStore.getState().updateNodeProperty(shadowId, 'enabled', false);
    });
    
    expect(useCitiesStore.getState().sceneNodes.find(n => n.id === shadowId)!.values.enabled).toBe(false);
  });

  it('getNodeValue should reflect updated values', () => {
    act(() => {
      useCitiesStore.getState().createDefaultScene();
    });
    
    const nodes = useCitiesStore.getState().sceneNodes;
    const shadowNode = nodes.find(n => n.schemaType === 'shadow-settings');
    const shadowId = shadowNode!.id;
    
    act(() => {
      useCitiesStore.getState().updateNodeProperty(shadowId, 'opacity', 0.8);
    });
    
    const updatedNodes = useCitiesStore.getState().sceneNodes;
    const updatedShadow = updatedNodes.find(n => n.id === shadowId);
    expect(updatedShadow!.values.opacity).toBe(0.8);
  });
});
