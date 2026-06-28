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
  setMergedOpacity,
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

  it('is transparent (shader needs it for blending)', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.transparent).toBe(true);
  });

  it('has double-sided rendering', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.side).toBe(THREE.DoubleSide);
  });

  it('has lights: true so directional shadow uniforms are auto-populated', () => {
    const mat = createMergedBuildingMaterial();
    // ShaderMaterial.lights is a public field used by WebGLRenderer to inject
    // the standard light/shadow uniforms (directionalShadowMap[], etc).
    expect((mat as unknown as { lights: boolean }).lights).toBe(true);
  });

  it('has fog: false so Three.js does not touch our custom fog uniforms', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fog).toBe(false);
  });

  it('declares shadow uniforms from UniformsLib.lights so getShadow() can read them', () => {
    const mat = createMergedBuildingMaterial();
    // Populated by THREE.UniformsLib.lights and consumed by the
    // shadowmap_pars_fragment include + getShadow() in the fragment shader.
    // (directionalShadowMap is created on-demand by WebGLRenderer at compile time.)
    expect(mat.uniforms.directionalShadowMatrix).toBeDefined();
    expect(mat.uniforms.directionalLightShadows).toBeDefined();
    expect(mat.uniforms.directionalLights).toBeDefined();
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

    // Colour uniforms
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

  it('uOpacity can be mutated from its default 1.0 to any opacity value', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    u.uOpacity.value = 0.5;
    expect(u.uOpacity.value).toBe(0.5);
    u.uOpacity.value = 0;
    expect(u.uOpacity.value).toBe(0);
    u.uOpacity.value = 1;
    expect(u.uOpacity.value).toBe(1);
  });
});

describe('mergedBuildingMaterial window uniforms', () => {
  it('has uFloorHeight with default 3.5', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uFloorHeight.value).toBe(3.5);
  });

  it('has uWindowEmissiveIntensity with default 0', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWindowEmissiveIntensity.value).toBe(0);
  });

  it('has uWindowLitFraction with default 0.5', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWindowLitFraction.value).toBe(0.5);
  });

  it('has uWindowReflectionIntensity with default 0 (reflections disabled)', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWindowReflectionIntensity.value).toBe(0);
  });

  it('has uWindowGridScale with default 0.5', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWindowGridScale.value).toBe(0.5);
  });

  it('has uWindowEmissiveColor with default warm orange', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWindowEmissiveColor.value.getHex()).toBe(0xffcc88);
  });

  it('fragment shader contains computeWindowPattern function', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('computeWindowPattern');
  });

  it('fragment shader uses floor bands for window pattern (like original CalcWindows)', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('floorBand');
  });

  it('fragment shader uses column lines for window pattern', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('colBand');
  });

  it('fragment shader contains stochastic seed for progressive window fill', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('colSeed');
  });

  it('fragment shader uses progressive fill order (floor-based, not all-at-once)', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('fillOrder');
    expect(mat.fragmentShader).toContain('maxFloors');
  });

  it('fragment shader contains simple sky reflection for windows', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('uWindowReflectionIntensity');
  });

  it('fragment shader window code darkens glass areas', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('glassDarken');
  });

  it('fragment shader window code uses uFloorHeight', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('uFloorHeight');
  });

  it('fragment shader uses uWindowGridScale for window UV', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('colUV');
  });

  it('fragment shader has per-building hue variation via buildingHue', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('buildingHue');
  });

  it('fragment shader uses ExtrudeGeometry coord convention (Z=up)', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('pos.z');
  });

  it('fragment shader contains computeCementTexture function', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('computeCementTexture');
  });

  it('fragment shader cement texture uses joint darkening', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('jointWidth');
  });

  it('fragment shader cement texture applied to tintedColor', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('cementFactor');
  });

  it('fragment shader envMap skyline reflection uses GetEnvMapSkyline', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('GetEnvMapSkyline');
  });

  it('fragment shader contains sun-tinted fog calculation', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('sunAlignment');
    expect(mat.fragmentShader).toContain('tintedFog');
  });

  it('creates material with fog:false (manual fog in shader)', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fog).toBe(false);
  });

  it('fog uniforms exist on the material object', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.uniforms.fogColor).toBeDefined();
    expect(mat.uniforms.fogNear).toBeDefined();
    expect(mat.uniforms.fogFar).toBeDefined();
    expect(mat.uniforms.fogColor.value).toBeInstanceOf(THREE.Color);
    expect(typeof mat.uniforms.fogNear.value).toBe('number');
    expect(typeof mat.uniforms.fogFar.value).toBe('number');
  });

  it('fragment shader uses world normal to detect top/bottom faces (post-bake: Y=up)', () => {
    const mat = createMergedBuildingMaterial();
    expect(mat.fragmentShader).toContain('abs(norm.y) > 0.7');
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

describe('scanner / material mutual exclusion', () => {
  it('fragment shader enters scanner branch before the litBase / window path', () => {
    const mat = createMergedBuildingMaterial();
    const src = mat.fragmentShader;
    // The scanner branch must appear before litBase (which is in the non-scanner path)
    const scannerBranchIdx = src.indexOf('uEnabled > 0.5');
    const litBaseIdx = src.indexOf('vec3 litBase');
    expect(scannerBranchIdx).toBeGreaterThanOrEqual(0);
    expect(litBaseIdx).toBeGreaterThanOrEqual(0);
    expect(scannerBranchIdx).toBeLessThan(litBaseIdx);
  });

  it('fragment shader scanner branch returns early (does not fall through to window/lighting code)', () => {
    const mat = createMergedBuildingMaterial();
    const src = mat.fragmentShader;
    // There must be a "return;" inside the scanner branch, before the lighting code
    const scannerBranchStart = src.indexOf('uEnabled > 0.5');
    const firstReturn = src.indexOf('return;', scannerBranchStart);
    const litBaseIdx = src.indexOf('litBase', scannerBranchStart);
    // The return must come before litBase is computed
    expect(firstReturn).toBeGreaterThanOrEqual(0);
    expect(firstReturn).toBeLessThan(litBaseIdx);
  });

  it('fragment shader scanner branch uses flat dark base colour (not litBase)', () => {
    const mat = createMergedBuildingMaterial();
    const src = mat.fragmentShader;
    expect(src).toContain('darkBase');
  });

  it('fragment shader lighting (computeLit) is NOT called inside scanner branch', () => {
    const mat = createMergedBuildingMaterial();
    const src = mat.fragmentShader;
    const scannerBranchStart = src.indexOf('uEnabled > 0.5');
    const earlyReturn = src.indexOf('return;', scannerBranchStart);
    // computeLit must not appear between scanner branch start and its early return
    const computeLitInBranch = src.indexOf('computeLit', scannerBranchStart);
    expect(computeLitInBranch === -1 || computeLitInBranch > earlyReturn).toBe(true);
  });

  it('fragment shader computeWindowPattern is NOT called inside scanner branch', () => {
    const mat = createMergedBuildingMaterial();
    const src = mat.fragmentShader;
    const scannerBranchStart = src.indexOf('uEnabled > 0.5');
    const earlyReturn = src.indexOf('return;', scannerBranchStart);
    const windowInBranch = src.indexOf('computeWindowPattern', scannerBranchStart);
    expect(windowInBranch === -1 || windowInBranch > earlyReturn).toBe(true);
  });

  it('fragment shader computeCementTexture is NOT called inside scanner branch', () => {
    const mat = createMergedBuildingMaterial();
    const src = mat.fragmentShader;
    const scannerBranchStart = src.indexOf('uEnabled > 0.5');
    const earlyReturn = src.indexOf('return;', scannerBranchStart);
    const cementInBranch = src.indexOf('computeCementTexture', scannerBranchStart);
    expect(cementInBranch === -1 || cementInBranch > earlyReturn).toBe(true);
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

describe('setMergedOpacity', () => {
  it('sets opacity to 0.5', () => {
    const mat = createMergedBuildingMaterial();
    setMergedOpacity(mat, 0.5);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uOpacity.value).toBe(0.5);
  });

  it('sets opacity to 0 (fully transparent)', () => {
    const mat = createMergedBuildingMaterial();
    setMergedOpacity(mat, 0);
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uOpacity.value).toBe(0);
  });

  it('sets opacity back to 1 (fully opaque) from any value', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    setMergedOpacity(mat, 0.3);
    expect(u.uOpacity.value).toBe(0.3);
    setMergedOpacity(mat, 1);
    expect(u.uOpacity.value).toBe(1);
  });

  it('clamps or accepts values outside 0-1 (float uniform — shader handles boundaries)', () => {
    // The shader multiplies uOpacity with the fragment colour, so values > 1
    // over-brighten and values < 0 are undefined. The helper passes through
    // whatever the caller sends — validation is the caller's responsibility.
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    setMergedOpacity(mat, 1.5);
    expect(u.uOpacity.value).toBe(1.5);
  });
});

describe('wireframe uniforms', () => {
  it('has uWireframeColor with default #4a4a55', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWireframeColor.value).toBeInstanceOf(THREE.Color);
    expect(u.uWireframeColor.value.getHex()).toBe(0x4a4a55);
  });

  it('has uWireframeEnabled with default 0', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    expect(u.uWireframeEnabled.value).toBe(0);
  });

  it('can set uWireframeColor to a different colour', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    u.uWireframeColor.value.set('#ff0000');
    expect(u.uWireframeColor.value.getHex()).toBe(0xff0000);
  });

  it('can enable wireframe via uWireframeEnabled', () => {
    const mat = createMergedBuildingMaterial();
    const u = mat.uniforms as unknown as MergedBuildingUniforms;
    u.uWireframeEnabled.value = 1;
    expect(u.uWireframeEnabled.value).toBe(1);
  });
});
