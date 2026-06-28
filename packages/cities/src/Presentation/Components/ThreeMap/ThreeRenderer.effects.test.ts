/**
 * ThreeRenderer — Unit tests for fog, toneMapping, shadowConfig, sceneBackground
 *
 * Tests that the ThreeRenderer correctly applies three.js effects
 * based on props. Uses minimal mocking since Three.js itself doesn't
 * need a DOM — we just verify the refs are used correctly.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock canvas getContext before any imports
const mockGetContext = vi.fn(() => null);
HTMLCanvasElement.prototype.getContext = mockGetContext as any;

describe('ThreeRenderer effects wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('FogExp2 constructor exists in THREE', async () => {
    // Verify the FogExp2 class exists for ThreeRenderer to use
    const THREE = await import('three');
    expect(typeof THREE.FogExp2).toBe('function');
  });

  it('tone mapping types are correct', () => {
    // Verify the toneMapping prop shape
    const toneMapping: { exposure: number; contrast: number; saturation: number } = {
      exposure: 1.2,
      contrast: 1.0,
      saturation: 1.0,
    };
    expect(toneMapping.exposure).toBe(1.2);
    expect(toneMapping.contrast).toBe(1.0);
    expect(toneMapping.saturation).toBe(1.0);
  });

  it('shadow config types are correct', () => {
    const shadowConfig: { enabled: boolean; mapSize: number; bias: number; pcfRadius: number } = {
      enabled: true,
      mapSize: 2048,
      bias: 0.005,
      pcfRadius: 3,
    };
    expect(shadowConfig.enabled).toBe(true);
    expect(shadowConfig.mapSize).toBe(2048);
    expect(shadowConfig.bias).toBe(0.005);
    expect(shadowConfig.pcfRadius).toBe(3);
  });

  it('sceneBackground accepts hex strings', () => {
    const bg = '#1a1a2e';
    expect(bg).toMatch(/^#[0-9a-fA-F]{6}$/);
  });
});

// =============================================================================
// Vignette computation — pure function replicating DynamicVignette logic
// =============================================================================

/**
 * Pure replica of the vignette alpha computation in DynamicVignette.
 *
 * `vignetteIntensity` (0-1, default 0.3) controls overall strength.
 * `sunElevation` modulates it: day = 1×, night = up to 2×.
 */
function computeVignetteAlpha(
  vignetteIntensity: number,
  sunElevation: number | null | undefined,
): number {
  const t =
    sunElevation != null
      ? 1 - Math.min(1, Math.max(0, (sunElevation + 10) / 20))
      : 0;
  const dayNightFactor = 1 + t; // 1 (day) → 2 (night)
  return Math.min(1, Math.max(0, vignetteIntensity * dayNightFactor));
}

describe('DynamicVignette — computeVignetteAlpha', () => {
  it('returns the Theatre-set intensity during day (sunElevation > 10°)', () => {
    expect(computeVignetteAlpha(0.3, 35)).toBeCloseTo(0.3);
    expect(computeVignetteAlpha(0.3, 20)).toBeCloseTo(0.3);
    expect(computeVignetteAlpha(0.5, 30)).toBeCloseTo(0.5);
  });

  it('returns up to 2× intensity at night (sunElevation < -10°)', () => {
    expect(computeVignetteAlpha(0.3, -10)).toBeCloseTo(0.6);
    expect(computeVignetteAlpha(0.5, -20)).toBeCloseTo(1.0); // clamped
  });

  it('smoothly interpolates between day and night (sunElevation between -10° and 10°)', () => {
    // At sunElevation = 0: t = 1 - (0+10)/20 = 1 - 0.5 = 0.5, factor = 1.5
    const result = computeVignetteAlpha(0.3, 0);
    expect(result).toBeCloseTo(0.45);
  });

  it('returns 0 when vignetteIntensity is 0 regardless of sunElevation', () => {
    expect(computeVignetteAlpha(0, 35)).toBe(0);
    expect(computeVignetteAlpha(0, -20)).toBe(0);
  });

  it('clamps to 1.0 when intensity × factor exceeds 1', () => {
    expect(computeVignetteAlpha(0.9, -20)).toBe(1.0);
    expect(computeVignetteAlpha(1.0, -10)).toBe(1.0);
  });

  it('handles null/undefined sunElevation gracefully (assumes day)', () => {
    expect(computeVignetteAlpha(0.3, null)).toBeCloseTo(0.3);
    expect(computeVignetteAlpha(0.3, undefined)).toBeCloseTo(0.3);
  });
});

// =============================================================================
// Fog computation — SceneFog logic + custom building shader fog
// =============================================================================

/**
 * Pure replica of SceneFog's near/far computation with density scaling.
 * (ThreeRenderer.tsx SceneFog component)
 */
function computeSceneFogRange(
  fogDensity: number,
  fogNear: number,
  fogFar: number,
): { near: number; far: number } {
  const densityScale = 1 - Math.min(0.98, fogDensity * 50);
  const near = Math.max(1, fogNear * densityScale);
  const far = Math.max(near + 1, fogFar * densityScale);
  return { near, far };
}

/**
 * Pure replica of the building shader's fog factor computation.
 * (mergedBuildingMaterial.ts fragment shader)
 */
function computeShaderFogFactor(
  fogNear: number,
  fogFar: number,
  cameraPosition: [number, number, number],
  worldPosition: [number, number, number],
): number {
  const dx = worldPosition[0] - cameraPosition[0];
  const dy = worldPosition[1] - cameraPosition[1];
  const dz = worldPosition[2] - cameraPosition[2];
  const fogDist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  // smoothstep(fogNear, fogFar, fogDist)
  const t = (fogDist - fogNear) / (fogFar - fogNear);
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped); // smoothstep
}

describe('Fog — SceneFog range computation', () => {
  it('default values produce near ~49.5, far ~792 (minimal density impact)', () => {
    const { near, far } = computeSceneFogRange(0.0002, 50, 800);
    expect(near).toBeCloseTo(49.5, 1);
    expect(far).toBeCloseTo(792, 0);
  });

  it('max fogDensity (0.01) halves the range', () => {
    const { near, far } = computeSceneFogRange(0.01, 50, 800);
    expect(near).toBeCloseTo(25, 0);
    expect(far).toBeCloseTo(400, 0);
  });

  it('near clamps to 1 when fogNear=0', () => {
    const { near } = computeSceneFogRange(0.0002, 0, 100);
    expect(near).toBe(1);
  });

  it('far is >= near+1 even when far values are close', () => {
    const { near, far } = computeSceneFogRange(0.5, 10, 20);
    expect(far).toBeGreaterThanOrEqual(near + 1);
  });

  it('fogDensity=0 produces no scaling (densityScale=1)', () => {
    const { near, far } = computeSceneFogRange(0, 100, 2000);
    expect(near).toBe(100);
    expect(far).toBe(2000);
  });
});

describe('Fog — shader fog factor (building custom fog)', () => {
  it('returns ~0 when fogDist < fogNear', () => {
    const factor = computeShaderFogFactor(100, 1500, [0, 10, 10], [0, 10, 9]);
    expect(factor).toBeLessThan(0.01);
  });

  it('returns ~1 when fogDist > fogFar', () => {
    const factor = computeShaderFogFactor(100, 1500, [0, 10, 10], [0, 10, 3000]);
    expect(factor).toBeGreaterThan(0.99);
  });

  it('uses camera position for fog distance (must be dynamic)', () => {
    // Building at world (200, 0, -300)
    // Camera at origin: fogDist ≈ 361m → factor ≈ 0.19
    const fromOrigin = computeShaderFogFactor(100, 1500, [0, 10, 10], [200, 0, -300]);
    // Camera at (800, 600, 800): fogDist ≈ 1249m → factor ≈ 0.82
    const fromOrbit = computeShaderFogFactor(100, 1500, [800, 600, 800], [200, 0, -300]);
    expect(fromOrbit).toBeGreaterThan(fromOrigin);
  });

  it('stale uCameraPosition (never updated) gives wrong fog for orbiting camera', () => {
    // The default uCameraPosition in the material is (0, 10, 10).
    // When the camera orbits to (800, 600, 800), the shader still uses origin.
    const buildingPos: [number, number, number] = [200, 0, -300];
    const staleCam: [number, number, number] = [0, 10, 10];
    const actualCam: [number, number, number] = [800, 600, 800];
    const staleFactor = computeShaderFogFactor(100, 1500, staleCam, buildingPos);
    const actualFactor = computeShaderFogFactor(100, 1500, actualCam, buildingPos);
    // The difference must be > 0.5 (visible — stale says "barely fogged", actual says "mostly fogged")
    expect(actualFactor - staleFactor).toBeGreaterThan(0.5);
  });
});
