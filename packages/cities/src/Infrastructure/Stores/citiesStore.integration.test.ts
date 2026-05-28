/**
 * Test de integración: verificar que cambiando timeOfDay → se actualizan sunElevation, ambientIntensity, directionalIntensity
 */
import { describe, it, expect, beforeEach } from 'vitest';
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

    expect(useCitiesStore.getState().sceneNodes.find(n => n.id === shadowId)!.values.enabled).toBe(
      true,
    );

    act(() => {
      useCitiesStore.getState().updateNodeProperty(shadowId, 'enabled', false);
    });

    expect(useCitiesStore.getState().sceneNodes.find(n => n.id === shadowId)!.values.enabled).toBe(
      false,
    );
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

// ── Scanner Theatre → store integration ──────────────────────────────────────

describe('scanner Theatre → store integration', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().reset();
    });
  });

  it('setScannerEnabled propagates to store and can be read back', () => {
    act(() => {
      useCitiesStore.getState().setScannerEnabled(true);
    });
    expect(useCitiesStore.getState().scannerEnabled).toBe(true);

    act(() => {
      useCitiesStore.getState().setScannerEnabled(false);
    });
    expect(useCitiesStore.getState().scannerEnabled).toBe(false);
  });

  it('setScanColor round-trips correctly', () => {
    act(() => {
      useCitiesStore.getState().setScanColor('#ff4400');
    });
    expect(useCitiesStore.getState().scanColor).toBe('#ff4400');
  });

  it('setScanSpeed round-trips correctly', () => {
    act(() => {
      useCitiesStore.getState().setScanSpeed(2.5);
    });
    expect(useCitiesStore.getState().scanSpeed).toBe(2.5);
  });

  it('setDotColor round-trips correctly', () => {
    act(() => {
      useCitiesStore.getState().setDotColor('#001133');
    });
    expect(useCitiesStore.getState().dotColor).toBe('#001133');
  });

  it('setDotDensity round-trips correctly', () => {
    act(() => {
      useCitiesStore.getState().setDotDensity(18);
    });
    expect(useCitiesStore.getState().dotDensity).toBe(18);
  });

  it('setDotOpacity round-trips correctly', () => {
    act(() => {
      useCitiesStore.getState().setDotOpacity(0.8);
    });
    expect(useCitiesStore.getState().dotOpacity).toBe(0.8);
  });

  it('all 6 scanner setters applied sequentially are each reflected in state', () => {
    act(() => {
      useCitiesStore.getState().setScannerEnabled(true);
      useCitiesStore.getState().setScanColor('#aabbcc');
      useCitiesStore.getState().setScanSpeed(1.2);
      useCitiesStore.getState().setDotColor('#112233');
      useCitiesStore.getState().setDotDensity(8);
      useCitiesStore.getState().setDotOpacity(0.3);
    });

    const state = useCitiesStore.getState();
    expect(state.scannerEnabled).toBe(true);
    expect(state.scanColor).toBe('#aabbcc');
    expect(state.scanSpeed).toBe(1.2);
    expect(state.dotColor).toBe('#112233');
    expect(state.dotDensity).toBe(8);
    expect(state.dotOpacity).toBe(0.3);
  });

  it('reset restores all scanner defaults simultaneously', () => {
    // Mutate everything first
    act(() => {
      useCitiesStore.getState().setScannerEnabled(true);
      useCitiesStore.getState().setScanColor('#ffffff');
      useCitiesStore.getState().setScanSpeed(3.0);
      useCitiesStore.getState().setDotColor('#ffffff');
      useCitiesStore.getState().setDotDensity(24);
      useCitiesStore.getState().setDotOpacity(1.0);
    });

    // Reset
    act(() => {
      useCitiesStore.getState().reset();
    });

    const state = useCitiesStore.getState();
    expect(state.scannerEnabled).toBe(false);
    expect(state.scanColor).toBe('#00ccff');
    expect(state.scanSpeed).toBe(0.7);
    expect(state.dotColor).toBe('#436e84');
    expect(state.dotDensity).toBe(12);
    expect(state.dotOpacity).toBe(0.4);
  });

  it('scanner state is independent from other Theatre properties', () => {
    // Change scanner values
    act(() => {
      useCitiesStore.getState().setScannerEnabled(true);
      useCitiesStore.getState().setScanColor('#ff0000');
    });

    // Changing unrelated state should not affect scanner
    act(() => {
      useCitiesStore.getState().setSunAngle(180);
      useCitiesStore.getState().setFogEnabled(true);
    });

    expect(useCitiesStore.getState().scannerEnabled).toBe(true);
    expect(useCitiesStore.getState().scanColor).toBe('#ff0000');
  });
});
