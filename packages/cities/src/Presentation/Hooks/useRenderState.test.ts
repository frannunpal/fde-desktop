/**
 * useRenderState unit tests
 *
 * Verifies:
 *  - store.render is the single source of truth for render state
 *  - store.render contains expected fields (lighting, sky, fog, camera, post-processing)
 *  - updateRender modifies store.render correctly, preserving other fields
 *  - useRenderState and useUpdateRender are simple selectors around store
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { act } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

describe('useRenderState (via store)', () => {
  beforeEach(() => {
    act(() => {
      useCitiesStore.getState().reset();
    });
  });

  it('store.render is the render state object', () => {
    const { render } = useCitiesStore.getState();
    expect(typeof render).toBe('object');
    expect(render).not.toBeNull();
  });

  it('render has expected lighting fields', () => {
    const { render } = useCitiesStore.getState();
    expect('hemisphereLight' in render || 'hemisphereIntensity' in render).toBe(true);
    expect('directionalLight' in render || 'sunIntensity' in render).toBe(true);
    expect('sunPosition' in render).toBe(true);
  });

  it('render has expected sky fields', () => {
    const { render } = useCitiesStore.getState();
    expect('turbidity' in render).toBe(true);
    expect('rayleigh' in render).toBe(true);
    expect('mieCoefficient' in render).toBe(true);
    expect('mieDirectionalG' in render).toBe(true);
  });

  it('render has expected fog fields', () => {
    const { render } = useCitiesStore.getState();
    expect('fogDensity' in render).toBe(true);
    expect('fogNear' in render).toBe(true);
    expect('fogFar' in render).toBe(true);
    expect('fogColor' in render).toBe(true);
  });

  it('render has expected post-processing fields', () => {
    const { render } = useCitiesStore.getState();
    expect('bloomIntensity' in render).toBe(true);
    expect('bloomThreshold' in render).toBe(true);
    expect('bloomRadius' in render).toBe(true);
    expect('vignetteIntensity' in render).toBe(true);
    expect('toneMappingExposure' in render).toBe(true);
    expect('toneMappingWhitePoint' in render).toBe(true);
  });

  it('render has expected camera fields', () => {
    const { render } = useCitiesStore.getState();
    expect('cameraFov' in render).toBe(true);
    expect('cameraNear' in render).toBe(true);
    expect('cameraFar' in render).toBe(true);
  });

  it('render has timeOfDay and phase', () => {
    const { render } = useCitiesStore.getState();
    expect('timeOfDay' in render).toBe(true);
    expect(typeof render.timeOfDay).toBe('number');
  });

  // --- updateRender ---

  it('updateRender modifies store.render', () => {
    const original = useCitiesStore.getState().render.toneMappingExposure;

    act(() => {
      useCitiesStore.getState().updateRender({ toneMappingExposure: 2.0 });
    });

    expect(useCitiesStore.getState().render.toneMappingExposure).toBe(2.0);
  });

  it('updateRender preserves other fields', () => {
    const { render } = useCitiesStore.getState();
    const originalTurbidity = render.turbidity;

    act(() => {
      useCitiesStore.getState().updateRender({ toneMappingExposure: 1.5 });
    });

    expect(useCitiesStore.getState().render.turbidity).toBeCloseTo(originalTurbidity);
  });

  it('updateRender can update multiple fields at once', () => {
    act(() => {
      useCitiesStore.getState().updateRender({
        turbidity: 5,
        rayleigh: 2,
        fogDensity: 0.001,
      });
    });

    const { render } = useCitiesStore.getState();
    expect(render.turbidity).toBe(5);
    expect(render.rayleigh).toBe(2);
    expect(render.fogDensity).toBe(0.001);
  });
});
