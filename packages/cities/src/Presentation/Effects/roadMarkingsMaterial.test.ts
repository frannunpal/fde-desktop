/**
 * roadMarkingsMaterial Tests
 *
 * Verifies that createRoadMaterial produces a ShaderMaterial with
 * the correct road-marking uniforms and shadow map support.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRoadMaterial } from './roadMarkingsMaterial';

describe('createRoadMaterial', () => {
  it('creates a ShaderMaterial', () => {
    const mat = createRoadMaterial();
    expect(mat).toBeInstanceOf(THREE.ShaderMaterial);
  });

  it('has double-sided rendering', () => {
    const mat = createRoadMaterial();
    expect(mat.side).toBe(THREE.DoubleSide);
  });

  it('has lights: true so directional shadow uniforms are auto-populated', () => {
    const mat = createRoadMaterial();
    expect((mat as unknown as { lights: boolean }).lights).toBe(true);
  });
});

describe('road material uniforms', () => {
  it('has uRoadColor with default #444444', () => {
    const mat = createRoadMaterial();
    const u = mat.uniforms;
    expect(u.uRoadColor.value).toBeInstanceOf(THREE.Color);
    expect(u.uRoadColor.value.getHex()).toBe(0x444444);
  });

  it('has uCenterColor with default #ffcc00 (double yellow)', () => {
    const mat = createRoadMaterial();
    expect(mat.uniforms.uCenterColor.value.getHex()).toBe(0xffcc00);
  });

  it('has uLaneColor with default #cccccc', () => {
    const mat = createRoadMaterial();
    expect(mat.uniforms.uLaneColor.value.getHex()).toBe(0xcccccc);
  });

  it('has uDashLen default 3.0', () => {
    const mat = createRoadMaterial();
    expect(mat.uniforms.uDashLen.value).toBe(3.0);
  });

  it('has uGapLen default 5.0', () => {
    const mat = createRoadMaterial();
    expect(mat.uniforms.uGapLen.value).toBe(5.0);
  });

  it('has uLaneWidth default 0.35', () => {
    const mat = createRoadMaterial();
    expect(mat.uniforms.uLaneWidth.value).toBe(0.35);
  });
});

describe('road material shadow support', () => {
  it('declares directionalShadowMatrix uniform from UniformsLib.lights', () => {
    const mat = createRoadMaterial();
    // Populated by THREE.UniformsLib.lights — required for getShadow() in the
    // fragment shader to receive shadows cast by buildings onto roads.
    expect(mat.uniforms.directionalShadowMatrix).toBeDefined();
    expect(mat.uniforms.directionalLightShadows).toBeDefined();
    expect(mat.uniforms.directionalLights).toBeDefined();
  });

  it('can set uRoadColor after construction', () => {
    const mat = createRoadMaterial();
    const color = mat.uniforms.uRoadColor.value as THREE.Color;
    color.set('#ff0000');
    expect(color.getHex()).toBe(0xff0000);
  });
});
