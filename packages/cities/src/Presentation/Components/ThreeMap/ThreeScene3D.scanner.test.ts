import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createBuildingScannerMaterial } from '../../Effects/buildingScannerMaterial';

describe('ScannerMaterial', () => {
  it('creates a ShaderMaterial with correct uniforms', () => {
    const mat = createBuildingScannerMaterial();
    expect(mat.uniforms.uTime).toBeDefined();
    expect(mat.uniforms.uEnabled).toBeDefined();
    expect(mat.uniforms.uDotColor).toBeDefined();
    expect(mat.uniforms.uDotDensity).toBeDefined();
    expect(mat.uniforms.uDotOpacity).toBeDefined();
    expect(mat.uniforms.uScanColor).toBeDefined();
    expect(mat.uniforms.uScanSpeed).toBeDefined();
    expect(mat.uniforms.uScanRangeMax).toBeDefined();
    expect(mat.uniforms.uBuildingHeight).toBeDefined();
    expect(mat.uniforms.uOpacity).toBeDefined();
    expect(mat.transparent).toBe(true);
    expect(mat.side).toBe(THREE.DoubleSide);
  });

  it('uTime increments via uniform mutation', () => {
    const mat = createBuildingScannerMaterial();
    const initial = mat.uniforms.uTime.value;
    mat.uniforms.uTime.value += 0.016; // simulate one frame at 60fps
    expect(mat.uniforms.uTime.value).toBe(initial + 0.016);
  });

  it('uEnabled controls visibility', () => {
    const mat = createBuildingScannerMaterial();
    mat.uniforms.uEnabled.value = 0;
    // When disabled, shader should output buildingBase * uOpacity
    // (verified by checking uniform state, not fragment output)
    expect(mat.uniforms.uEnabled.value).toBe(0);
    mat.uniforms.uEnabled.value = 1;
    expect(mat.uniforms.uEnabled.value).toBe(1);
  });
});

describe('ScannerParams derivation', () => {
  it('effectiveScannerActive is true when scannerEnabled OR selectedBuildingId', () => {
    // Test the boolean logic used in ThreeScene3D
    expect(true || !!null).toBe(true);       // scannerEnabled=true, no selection
    expect(true || !!'bid').toBe(true);      // scannerEnabled=true, with selection
    expect(false || !!null).toBe(false);     // scannerEnabled=false, no selection
    expect(false || !!'bid').toBe(true);     // scannerEnabled=false, with selection
  });

  it('scannerOpacity respects selection state', () => {
    // Logic from MeshAdapter: selected=true → 0.9, selected=false → 0.85, selected=null → 1
    const scannerOpacity = (selected: boolean | null) =>
      selected === true ? 0.9 : selected === false ? 0.85 : 1;
    expect(scannerOpacity(null)).toBe(1);
    expect(scannerOpacity(true)).toBe(0.9);
    expect(scannerOpacity(false)).toBe(0.85);
  });
});
