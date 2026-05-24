/**
 * mergedBuildingMaterial Tests
 *
 * Verifies that createMergedBuildingMaterial produces a ShaderMaterial
 * with the correct uniforms and that the helper functions correctly
 * update those uniforms.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  createMergedBuildingMaterial,
  updateMergedSelection,
  setMergedScannerParams,
} from './mergedBuildingMaterial';
import type { MergedBuildingUniforms } from './mergedBuildingMaterial';

describe('createMergedBuildingMaterial', () => {
  it('creates a ShaderMaterial', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat).toBeInstanceOf(THREE.ShaderMaterial);
  });

  it('has vertexColors enabled', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.vertexColors).toBe(true);
  });

  it('is transparent', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.transparent).toBe(true);
  });

  it('has double-sided rendering', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.side).toBe(THREE.DoubleSide);
  });
});

describe('mergedBuildingMaterial uniforms', () => {
  it('has all required uniforms with default values', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;

    expect(u.uTime.value).toBe(0);
    expect(u.uEnabled.value).toBe(0);
    expect(u.uOpacity.value).toBe(1);
    expect(u.uSelectedBuildingId.value).toBe(-1);
    expect(u.uHoveredBuildingId.value).toBe(-1);
    expect(u.uUnselectedOpacity.value).toBe(0.15);

    // Color uniforms
    expect(u.uDotColor.value).toBeInstanceOf(THREE.Color);
    expect(u.uScanColor.value).toBeInstanceOf(THREE.Color);

    // Numeric uniforms
    expect(typeof u.uDotDensity.value).toBe('number');
    expect(typeof u.uDotOpacity.value).toBe('number');
    expect(typeof u.uScanSpeed.value).toBe('number');
    expect(typeof u.uScanRangeMax.value).toBe('number');
    expect(typeof u.uBuildingHeight.value).toBe('number');
  });

  it('uDotColor defaults to a muted blue', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    const color = u.uDotColor.value;
    // Default is 0x436e84
    expect(color.getHex()).toBe(0x436e84);
  });

  it('uScanColor defaults to a bright cyan', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    const color = u.uScanColor.value;
    expect(color.getHex()).toBe(0x00ccff);
  });
});

describe('updateMergedSelection', () => {
  it('sets uSelectedBuildingId to expected index when buildingId is found in idMap', () => {
    const mat = createMergedBuildingMaterial();
    const idMap = ['b-0', 'b-1', 'b-2'];

    updateMergedSelection(mat, 'b-1', null, idMap, 0.2);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uSelectedBuildingId.value).toBe(1);
    expect(u.uHoveredBuildingId.value).toBe(-1);
    expect(u.uUnselectedOpacity.value).toBeCloseTo(0.2);
  });

  it('sets uSelectedBuildingId to -1 when buildingId is null (no selection)', () => {
    const mat = createMergedBuildingMaterial();
    const idMap = ['b-0', 'b-1'];

    updateMergedSelection(mat, null, null, idMap, 0.15);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uSelectedBuildingId.value).toBe(-1);
  });

  it('sets uHoveredBuildingId to expected index', () => {
    const mat = createMergedBuildingMaterial();
    const idMap = ['b-0', 'b-1', 'b-2'];

    updateMergedSelection(mat, null, 'b-2', idMap, 0.15);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uHoveredBuildingId.value).toBe(2);
  });

  it('returns -1 when buildingId is not found in idMap', () => {
    const mat = createMergedBuildingMaterial();
    const idMap = ['b-0', 'b-1'];

    updateMergedSelection(mat, 'b-unknown', null, idMap, 0.15);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uSelectedBuildingId.value).toBe(-1);
  });

  it('updates uUnselectedOpacity', () => {
    const mat = createMergedBuildingMaterial();
    const idMap = ['b-0'];

    updateMergedSelection(mat, 'b-0', null, idMap, 0.5);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uUnselectedOpacity.value).toBeCloseTo(0.5);

    updateMergedSelection(mat, 'b-0', null, idMap, 0.05);
    expect(u.uUnselectedOpacity.value).toBeCloseTo(0.05);
  });

  it('sets both selected and hovered simultaneously', () => {
    const mat = createMergedBuildingMaterial();
    const idMap = ['b-A', 'b-B', 'b-C'];

    updateMergedSelection(mat, 'b-A', 'b-C', idMap, 0.3);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uSelectedBuildingId.value).toBe(0);
    expect(u.uHoveredBuildingId.value).toBe(2);
    expect(u.uUnselectedOpacity.value).toBeCloseTo(0.3);
  });
});

describe('setMergedScannerParams', () => {
  it('updates scan color', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { scanColor: '#ff0000' });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uScanColor.value.getHex()).toBe(0xff0000);
  });

  it('updates dot color', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { dotColor: '#00ff00' });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uDotColor.value.getHex()).toBe(0x00ff00);
  });

  it('updates scan speed', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { scanSpeed: 1.5 });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uScanSpeed.value).toBe(1.5);
  });

  it('updates dot density', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { dotDensity: 0.5 });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uDotDensity.value).toBe(0.5);
  });

  it('updates dot opacity', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { dotOpacity: 0.8 });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uDotOpacity.value).toBe(0.8);
  });

  it('updates cityMaxHeight via uScanRangeMax', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { cityMaxHeight: 120 });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uScanRangeMax.value).toBe(120);
  });

  it('does not crash with empty params', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, {});
    // All uniforms should remain at defaults
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uScanSpeed.value).toBe(0.7);
    expect(u.uDotDensity.value).toBe(0.25);
  });

  it('does not crash with partial params', () => {
    const mat = createMergedBuildingMaterial();
    setMergedScannerParams(mat, { scanColor: '#ff6600' });
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uScanColor.value.getHex()).toBe(0xff6600);
    // Other params should still be defaults
    expect(u.uDotDensity.value).toBe(0.25);
  });
});
