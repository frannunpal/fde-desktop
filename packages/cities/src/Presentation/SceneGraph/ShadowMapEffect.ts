/**
 * ShadowMapEffect — custom deck.gl Effect for shadow mapping.
 *
 * Replaces the built-in `_shadow: true` pipeline (which has a known bug with
 * GeoJsonLayer / SolidPolygonLayer causing fragments outside the light frustum
 * to be fully shadowed when the camera rotates).
 *
 * Architecture:
 *   preRender()            — calculates light-space VP matrix from viewport +
 *                            sun direction, renders all shadow-casting layers
 *                            into an offscreen FBO from the light's POV.
 *   getShaderModuleProps() — passes the FBO texture + matrices to every layer
 *                            via the cityshadow shader module.
 *
 * The cityshadow shader module (shadowModule.ts):
 *   - Uses deck.gl's `project` module so all projection modes work correctly.
 *   - Guards out-of-frustum UVs → no black artefacts when rotating.
 *   - PCF 3×3 soft shadows.
 */

import { Matrix4, Vector3 } from '@math.gl/core';
import { _LayersPass as LayersPass } from '@deck.gl/core';
import type { Effect, EffectContext, PreRenderOptions, Layer, Viewport, View } from '@deck.gl/core';
import type { Device, Framebuffer, Texture } from '@luma.gl/core';

import cityshadowModule, { setCityshadowUniforms, DEFAULT_SHADOW_COLOR } from './shadowModule';

// ── Helpers ──────────────────────────────────────────────────────────────────

function createDummyTexture(device: Device): Texture {
  return device.createTexture({
    format: 'rgba8unorm',
    width: 1,
    height: 1,
    sampler: {
      minFilter: 'linear',
      magFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
    },
  });
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface ShadowMapEffectOptions {
  /** When false, skip shadow rendering (effect resolves to a no-op). Default true. */
  enabled?: boolean;
  /** Unit direction vector FROM scene TOWARDS sun (Y-up world space) */
  lightDirection: [number, number, number];
  /** Shadow map resolution in pixels (square). Default 1024. */
  shadowMapSize?: number;
  /** Shadow RGBA — rgb = shadow tint, a = max darkness (0–1). Default [0,0,0,0.5] */
  shadowColor?: [number, number, number, number];
  /** Depth bias to avoid self-shadowing. Default -0.007. */
  shadowBias?: number;
  /** Apparent size of the light source (controls global shadow softness). Default 2.0. */
  lightSize?: number;
  /** Max building height in metres used to size the shadow frustum. Default 500. */
  maxBuildingHeight?: number;
  /** PCF kernel radius: 1=3×3, 2=5×5, 3=7×7. Default 1. */
  pcfRadius?: number;
}

// ── Internal shadow pass ─────────────────────────────────────────────────────

class ShadowPass extends LayersPass {
  fbo: Framebuffer;
  private readonly _dummy: Texture;

  constructor(device: Device, mapSize: number) {
    super(device, { id: 'cityshadow-pass' });

    this._dummy = createDummyTexture(device);

    const shadowMap = device.createTexture({
      format: 'rgba8unorm',
      width: 1,
      height: 1,
      sampler: {
        minFilter: 'linear',
        magFilter: 'linear',
        addressModeU: 'clamp-to-edge',
        addressModeV: 'clamp-to-edge',
      },
    });
    const depthBuffer = device.createTexture({ format: 'depth16unorm', width: 1, height: 1 });

    this.fbo = device.createFramebuffer({
      id: 'cityshadow-fbo',
      width: mapSize,
      height: mapSize,
      colorAttachments: [shadowMap],
      depthStencilAttachment: depthBuffer,
    });
  }

  delete(): void {
    this._dummy?.destroy();
    this.fbo?.destroy();
    (this.fbo as unknown) = null;
  }

  getShadowMap(): Texture {
    return this.fbo.colorAttachments[0].texture;
  }

  render(params: Record<string, unknown>): void {
    super.render({
      ...params,
      clearColor: [1, 1, 1, 1],
      target: this.fbo,
      pass: 'cityshadow',
    } as any); // as any: super.render() params are Record<string, unknown>; we pass structured data from deck.gl
  }

  protected getLayerParameters(layer: Layer): Record<string, unknown> {
    return {
      ...layer.props.parameters,
      blend: false,
      depthWriteEnabled: true,
      depthCompare: 'less-equal',
    };
  }

  shouldDrawLayer(layer: Layer): boolean {
    // shadowEnabled is a custom layer prop — not part of deck.gl public types
    return (layer.props as any).shadowEnabled !== false;
  }

  getShaderModuleProps(
    _layer: Layer,
    _effects: Effect[],
    other: Record<string, unknown>,
  ): Record<string, unknown> {
    return {
      cityshadow: {
        project: other.project,
        drawToShadowMap: true,
        shadowMap: this._dummy,
      },
    };
  }
}

// ── Effect ───────────────────────────────────────────────────────────────────

export class ShadowMapEffect implements Effect {
  id = 'cityshadow-effect';
  props!: ShadowMapEffectOptions;

  private _pass: ShadowPass | null = null;
  private _dummy: Texture | null = null;

  /** Light-space VP matrix computed each frame in preRender */
  private _vpMatrix: Matrix4 | null = null;

  constructor(opts: ShadowMapEffectOptions) {
    this.props = opts;
  }

  // deck.gl calls setProps when the same effect id is reused with new options.
  setProps(props: ShadowMapEffectOptions): void {
    this.props = { ...this.props, ...props };
    // Push to shared state as fallback — works around deck.gl not calling
    // getShaderModuleProps for custom modules in some configurations.
    setCityshadowUniforms({
      shadowBias: props.shadowBias,
      pcfRadius: props.pcfRadius,
      lightSize: props.lightSize,
      shadowMapSize: props.shadowMapSize ? [props.shadowMapSize, props.shadowMapSize] : undefined,
      shadowColor: props.shadowColor,
    });
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  setup(ctx: EffectContext): void {
    this._dummy = createDummyTexture(ctx.device);
    this._pass = new ShadowPass(ctx.device, this.props.shadowMapSize ?? 1024);
    // Seed shared state so getUniforms never returns cityshadow_uShadowMap: null
    setCityshadowUniforms({ shadowMap: this._dummy });
    // Register cityshadow module globally so its uniforms are accessible
    // to shader consumers (scanner, extensions, etc.), even though the
    // built-in shadow module handles the actual visual shadow rendering.
    // The cityshadow module's filter is a pass-through (useShadowMap: false
    // in getShaderModuleProps) to avoid double-applying shadows.
    // _addDefaultShaderModule is deck.gl internal API — not in public Deck type
    (ctx.deck as any)._addDefaultShaderModule(cityshadowModule);
  }

  cleanup(_ctx: EffectContext): void {
    // Reset shared state so the globally-registered cityshadow module doesn't
    // try to use a deleted texture when this effect is removed from effects[]
    // (e.g. during scanner mode). Without this, useShadowMap stays true from
    // the last preRender() call, the module samples from a destroyed FBO,
    // and building surfaces render black/invalid.
    setCityshadowUniforms({ useShadowMap: false, shadowMap: null });
    this._pass?.delete();
    this._pass = null;
    this._dummy?.destroy();
    this._dummy = null;
    // NOTE: _removeDefaultShaderModule is intentionally not called — the
    // cityshadow module stays registered for the lifetime of the page.
    // Matching remove/add here would cause race conditions on effect removal
    // (module removed while layers still reference it).
  }

  // ── Pre-render: build shadow map (or skip when disabled) ─────────────────────

  preRender(opts: PreRenderOptions): void {
    // When not enabled, release the shadow map and mark useShadowMap=false
    // so globally-registered consumers don't try to sample a stale FBO.
    if (!(this.props.enabled ?? true)) {
      this._vpMatrix = null;
      setCityshadowUniforms({ useShadowMap: false, shadowMap: this._dummy! });
      return;
    }
    const viewport = opts.viewports?.[0];
    if (!viewport || !this._pass) return;

    const mapSize = this.props.shadowMapSize ?? 1024;
    const { width: fw, height: fh } = this._pass.fbo;
    if (fw !== mapSize || fh !== mapSize) {
      this._pass.fbo.resize({ width: mapSize, height: mapSize });
    }

    this._vpMatrix = this._buildLightVP(viewport, this.props.maxBuildingHeight ?? 500);
    if (!this._vpMatrix) return;

    this._pass.render({
      layers: opts.layers,
      layerFilter: opts.layerFilter,
      viewports: opts.viewports,
      onViewportActive: opts.onViewportActive,
      views: opts.views as Record<string, View>,
      effects: opts.effects,
      shaderModuleProps: {
        cityshadow: {
          project: {},
          drawToShadowMap: true,
          viewProjectionMatrix: [...this._vpMatrix],
          projectCenter: [0, 0, 0, 0],
        },
      },
    });

    // Shadow pass complete — bind the real shadow map for the main render pass.
    // useShadowMap: true — the custom ShadowMapEffect handles visual shadow
    // rendering with a scene-sampling frustum (_buildLightVP) that correctly
    // covers tall buildings at any camera height.
    setCityshadowUniforms({
      useShadowMap: true,
      shadowMap: this._pass.getShadowMap(),
      viewProjectionMatrix: [...this._vpMatrix] as number[],
      projectCenter: [0, 0, 0, 0] as [number, number, number, number],
    });
  }

  // ── Shader module props per layer ──────────────────────────────────────────

  getShaderModuleProps(_layer: Layer, other: Record<string, unknown>): Record<string, unknown> {
    const mapSize = this.props.shadowMapSize ?? 1024;
    const shadowMap = this._pass?.getShadowMap() ?? this._dummy!;

    const shadowBias = this.props.shadowBias ?? -0.007;
    const pcfRadius = this.props.pcfRadius ?? 1;
    const lightSize = this.props.lightSize ?? 2.0;
    const shadowColor = this.props.shadowColor ?? DEFAULT_SHADOW_COLOR;

    if (!this._vpMatrix) {
      // Push to shared state anyway (belt-and-suspenders with setProps/preRender)
      setCityshadowUniforms({
        useShadowMap: false,
        shadowMap,
        shadowMapSize: [mapSize, mapSize] as [number, number],
        shadowBias,
        pcfRadius,
        lightSize,
        shadowColor,
      });
      return {
        cityshadow: {
          project: other.project,
          useShadowMap: false,
          shadowMap,
          shadowMapSize: [mapSize, mapSize],
          shadowBias,
          pcfRadius,
          lightSize,
          viewProjectionMatrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          projectCenter: [0, 0, 0, 0],
          shadowColor,
        },
      };
    }

    return {
      cityshadow: {
        project: other.project,
        // useShadowMap: true — custom ShadowMapEffect handles visual
        // shadow rendering with scene-sampling frustum. The built-in
        // shadow module is NOT active (no _shadow:true on DirectionalLight)
        // so there is no conflict.
        useShadowMap: true,
        shadowMap,
        shadowMapSize: [mapSize, mapSize] as [number, number],
        shadowBias,
        pcfRadius,
        lightSize,
        viewProjectionMatrix: [...this._vpMatrix],
        projectCenter: [0, 0, 0, 0],
        shadowColor,
      },
    };
  }

  // ── Light VP matrix ────────────────────────────────────────────────────────

  /**
   * Builds an orthographic light-space VP matrix.
   *
   * Strategy: unproject a grid of screen pixels to common space at two
   * depths (ground z=0, and z=buildingHeight), then fit the light frustum
   * around all resulting points.
   *
   * Uses pixelUnprojectionMatrix (always available on geospatial viewports)
   * via manual mat4 × pixel multiplication to stay in common space.
   */
  private _buildLightVP(viewport: Viewport, maxBuildingHeight = 500): Matrix4 | null {
    const pixelUnprojMat: number[] | undefined = viewport.pixelUnprojectionMatrix;
    if (!pixelUnprojMat) return null;

    const vpCenter: number[] = viewport.center ?? [0, 0, 0];
    const unitsPerMeter: number = viewport.distanceScales?.unitsPerMeter?.[2] ?? 1;
    const buildingHeightCommon = maxBuildingHeight * unitsPerMeter;

    // Step 1 — collect scene points in common space (centered at vpCenter).
    const { width: W, height: H } = viewport;
    const steps = 5;
    const scenePoints: [number, number, number][] = [];

    for (let ix = 0; ix <= steps; ix++) {
      for (let iy = 0; iy <= steps; iy++) {
        const ground = this._screenToCommon(
          [(ix / steps) * W, (iy / steps) * H, 0],
          pixelUnprojMat,
        );
        const gx = ground[0] - vpCenter[0];
        const gy = ground[1] - vpCenter[1];
        const gz = ground[2] - vpCenter[2];
        scenePoints.push([gx, gy, gz]);
        scenePoints.push([gx, gy, gz + buildingHeightCommon]);
      }
    }

    // Step 2 — find the scene extent in common space so we can place the
    // light eye far enough outside it. The eye must be at a distance much
    // larger than the scene radius so that near/far values in light space
    // are large enough to avoid precision issues with the depth bias.
    const sceneRadius = scenePoints.reduce((max, p) => {
      const d = Math.sqrt(p[0] ** 2 + p[1] ** 2 + p[2] ** 2);
      return Math.max(max, d);
    }, 0);

    // Place eye 10× the scene radius away along the light direction.
    // Minimum 1 to avoid degenerate lookAt when sceneRadius≈0 on first frame.
    const eyeDistance = Math.max(1, sceneRadius * 10);
    const lightDir = new Vector3(this.props.lightDirection).normalize();
    const eye = lightDir.scale(eyeDistance);

    // Avoid degenerate lookAt when sun is near zenith (eye ≈ [0,1,0]).
    const up: [number, number, number] = Math.abs(lightDir.y) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const viewMatrix = new Matrix4().lookAt({ eye, center: [0, 0, 0], up });

    // Step 3 — transform scene points to light space and fit ortho frustum.
    const lightPoints = scenePoints.map(p => Array.from(viewMatrix.transform(p)));

    const xs = lightPoints.map(p => p[0]);
    const ys = lightPoints.map(p => p[1]);
    const zs = lightPoints.map(p => -p[2]); // OpenGL: camera looks along -Z

    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys);
    const zMin = Math.max(0.001, Math.min(...zs));
    const zMax = Math.max(...zs) + eyeDistance * 0.1; // add slack behind the scene

    // 5% margin so shadow edges don't clip at screen borders.
    const hPad = Math.max(xMax - xMin, yMax - yMin) * 0.05;

    const projMatrix = new Matrix4().ortho({
      left: xMin - hPad,
      right: xMax + hPad,
      bottom: yMin - hPad,
      top: yMax + hPad,
      near: Math.max(0.001, zMin),
      far: Math.max(zMax, zMin + 0.001),
    });

    return projMatrix.multiplyRight(viewMatrix);
  }

  private _screenToCommon(
    pixel: [number, number, number | undefined],
    m: number[],
  ): [number, number, number] {
    const [x, y, pz] = pixel;
    const z = pz ?? 0;
    const vx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const vy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const vz = m[2] * x + m[6] * y + m[10] * z + m[14];
    const vw = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
    return Number.isFinite(pz) ? [vx / vw, vy / vw, vz / vw] : [vx / vw, vy / vw, 0];
  }
}
