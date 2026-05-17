/**
 * ShadowMapEffect — Custom deck.gl Effect implementing shadow mapping
 * via framebuffer objects (FBO) and renders a depth pass from the light's POV.
 *
 * Architecture:
 *   ┌─────────────────────┐
 *   │  ShadowMapEffect    │  ← implements Effect interface
 *   │  ├─ FBO (rgba8unorm)│     depth packed as RGBA
 *   │  ├─ depth16unorm    │     for depth testing
 *   │  └─ ShadowPass      │     renders layers from light POV
 *   ├─────────────────────┤
 *   │  preRender()        │  ← calculates matrices + renders shadow pass
 *   │  getShaderModuleProps│ ← provides shadow map + matrices to layers
 *   └─────────────────────┘
 *
 * Uses the shadowModule (shadowModule.ts) for shader-side depth testing.
 *
 * @see https://solar-vortex.github.io/blog/post/customshaders/
 */

import { Matrix4, Vector3 } from '@math.gl/core';
import { _LayersPass as LayersPass } from '@deck.gl/core';
import type { Effect, EffectContext, PreRenderOptions, Layer, Viewport, View } from '@deck.gl/core';
import type { Device, Framebuffer, Texture } from '@luma.gl/core';

import cityshadowModule from './shadowModule';

// ─── Constants ─────────────────────────────────────────────────────────────

const DEFAULT_SHADOW_COLOR: [number, number, number, number] = [0, 0, 0, 0.6];
const DBG = '[Shadow]';

// ─── ShadowPass (internal) ──────────────────────────────────────────────────

/**
 * Extends deck.gl's LayersPass to render all shadow-casting layers
 * from the light's perspective into an offscreen framebuffer.
 */
class ShadowPass extends LayersPass {
  fbo: Framebuffer;

  constructor(
    device: Device,
    private maxMapSize: number,
  ) {
    super(device, { id: 'city-shadow-pass' });
    console.log(DBG, 'ShadowPass constructed, maxMapSize:', maxMapSize);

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

    const depthBuffer = device.createTexture({
      format: 'depth16unorm',
      width: 1,
      height: 1,
    });

    this.fbo = device.createFramebuffer({
      id: 'city-shadowmap-fbo',
      width: 1,
      height: 1,
      colorAttachments: [shadowMap],
      depthStencilAttachment: depthBuffer,
    });
  }

  delete(): void {
    console.log(DBG, 'ShadowPass.delete()');
    if (this.fbo) {
      this.fbo.destroy();
      (this.fbo as unknown) = null;
    }
  }

  getShadowMap(): Texture {
    return this.fbo.colorAttachments[0].texture;
  }

  render(params: Record<string, any>): void {
    const viewport = params.viewports?.[0];
    if (!viewport) {
      console.warn(DBG, 'render: no viewport, skipping');
      return;
    }

    const pixelRatio = (this.device as any)?.canvasContext?.cssToDeviceRatio?.() ?? 1;
    const w = Math.round(viewport.width * pixelRatio);
    const h = Math.round(viewport.height * pixelRatio);
    const maxS = this.maxMapSize;
    const newW = Math.min(w, maxS);
    const newH = Math.min(h, maxS);

    if (this.fbo.width !== newW || this.fbo.height !== newH) {
      console.log(
        DBG,
        `render: resizing FBO ${this.fbo.width}x${this.fbo.height} → ${newW}x${newH} (vp=${viewport.width}x${viewport.height}, pixelRatio=${pixelRatio})`,
      );
      this.fbo.resize({ width: newW, height: newH });
    }

    const clearColor: [number, number, number, number] = [1, 1, 1, 1];
    const target = this.fbo;

    console.log(
      DBG,
      `render: shadow pass start FBO=${newW}x${newH}, layers=${params.layers?.length ?? '?'}`,
    );
    super.render({
      ...params,
      clearColor,
      target,
      pass: 'city-shadow',
    } as any);
    console.log(DBG, 'render: shadow pass done');
  }

  protected getLayerParameters(
    layer: Layer,
    _layerIndex: number,
    _viewport: Viewport,
  ): Record<string, any> {
    return {
      ...layer.props.parameters,
      blend: false,
      depthWriteEnabled: true,
      depthCompare: 'less-equal',
    };
  }

  shouldDrawLayer(layer: Layer): boolean {
    const enabled = (layer.props as any).shadowEnabled !== false;
    console.log(
      DBG,
      `shouldDrawLayer: ${layer.id} shadowEnabled=${(layer.props as any).shadowEnabled} → ${enabled}`,
    );
    return enabled;
  }

  getShaderModuleProps(
    _layer: Layer,
    _effects: Effect[],
    otherShaderModuleProps: Record<string, any>,
  ): Record<string, any> {
    console.log(DBG, 'getShaderModuleProps (ShadowPass): drawToShadowMap=true');
    return {
      cityshadow: {
        project: otherShaderModuleProps.project,
        drawToShadowMap: true,
      },
    };
  }
}

// ─── Effect ─────────────────────────────────────────────────────────────────

export type ShadowMapEffectProps = {
  /** Normalized direction vector FROM light TOWARDS scene */
  lightDirection: [number, number, number];
  /** Maximum shadow map resolution (px, clamped to viewport size) */
  shadowMapSize?: number;
  /** Shadow color + intensity (a = intensity, default [0,0,0,0.6]) */
  shadowColor?: [number, number, number, number];
  /** Enable/disable shadow mapping */
  enabled?: boolean;
};

export class ShadowMapEffect implements Effect {
  id = 'city-shadow-effect';
  props!: ShadowMapEffectProps;

  private shadowPass: ShadowPass | null = null;
  private context: EffectContext | null = null;
  private lightDir: [number, number, number] = [0, 0, 0];
  private currentViewProjection: Matrix4 | null = null;
  private dummyShadowMap: Texture | null = null;

  constructor(props: ShadowMapEffectProps) {
    console.log(DBG, 'ShadowMapEffect constructor', props);
    this.setProps(props);
  }

  setProps(props: ShadowMapEffectProps): void {
    const prevEnabled = this.props?.enabled;
    const prevMapSize = this.props?.shadowMapSize;

    this.props = props;
    this.lightDir = props.lightDirection;
    console.log(
      DBG,
      `setProps: enabled=${props.enabled} mapSize=${props.shadowMapSize} dir=[${props.lightDirection.map(n => n.toFixed(3))}]`,
    );

    if (this.context) {
      if (prevEnabled !== props.enabled || prevMapSize !== props.shadowMapSize) {
        console.log(
          DBG,
          `setProps: recreating shadow pass (enabled: ${prevEnabled}→${props.enabled}, mapSize: ${prevMapSize}→${props.shadowMapSize})`,
        );
        if (this.shadowPass) {
          this.shadowPass.delete();
          this.shadowPass = null;
        }

        if (props.enabled !== false) {
          this.shadowPass = new ShadowPass(this.context.device, props.shadowMapSize ?? 2048);
          console.log(DBG, 'setProps: adding cityshadow module globally');
          (this.context.deck as any)._addDefaultShaderModule?.(cityshadowModule);
        } else {
          console.log(DBG, 'setProps: removing cityshadow module globally');
          (this.context.deck as any)._removeDefaultShaderModule?.(cityshadowModule);
        }
      }
    }
  }

  // ─── Lifecycle ──────────────────────────────────────────────────────────

  setup(context: EffectContext): void {
    this.context = context;
    console.log(DBG, 'setup() called, enabled=', this.props.enabled);

    if (!this.dummyShadowMap) {
      console.log(DBG, 'setup: creating dummy shadow map');
      this.dummyShadowMap = context.device.createTexture({
        width: 1,
        height: 1,
      });
    }

    if (!this.shadowPass && this.props.enabled !== false) {
      console.log(DBG, 'setup: creating ShadowPass');
      this.shadowPass = new ShadowPass(context.device, this.props.shadowMapSize ?? 2048);
      console.log(DBG, 'setup: adding cityshadow module globally');
      (context.deck as any)._addDefaultShaderModule?.(cityshadowModule);
    }
  }

  cleanup(context: EffectContext): void {
    console.log(DBG, 'cleanup()');
    if (this.shadowPass) {
      this.shadowPass.delete();
      this.shadowPass = null;
    }
    if (this.dummyShadowMap) {
      this.dummyShadowMap.destroy();
      this.dummyShadowMap = null;
    }
    console.log(DBG, 'cleanup: removing cityshadow module globally');
    (context.deck as any)._removeDefaultShaderModule?.(cityshadowModule);
    this.context = null;
  }

  // ─── Pre-render: render shadow map ─────────────────────────────────────

  preRender(opts: PreRenderOptions): void {
    if (!this.shadowPass || this.props.enabled === false) {
      console.log(DBG, 'preRender: skipped (no pass or disabled)');
      return;
    }

    const viewport = opts.viewports?.[0];
    if (!viewport) {
      console.warn(DBG, 'preRender: no viewport');
      return;
    }

    console.log(
      DBG,
      `preRender: viewport ${viewport.width}x${viewport.height}, isGeo=${viewport.isGeospatial}, center=${(viewport as any).center?.map((n: number) => n.toFixed(2))}`,
    );

    this.currentViewProjection = this._buildLightMatrix(viewport);

    if (!this.currentViewProjection) {
      console.warn(DBG, 'preRender: buildLightMatrix returned null');
      return;
    }

    console.log(DBG, 'preRender: matrix computed, triggering shadow pass render');
    this.shadowPass.render({
      layers: opts.layers as Layer[],
      layerFilter: opts.layerFilter as any,
      viewports: opts.viewports as Viewport[],
      onViewportActive: opts.onViewportActive as any,
      views: opts.views as Record<string, View>,
      effects: opts.effects,
      shaderModuleProps: {
        cityshadow: {
          shadowLightId: 0,
          shadowMatrices: [this.currentViewProjection],
          shadowMap: this.dummyShadowMap,
        },
      },
    });
  }

  // ─── Shader module props ─────────────────────────────────────────────

  getShaderModuleProps(
    _layer: Layer,
    otherShaderModuleProps: Record<string, any>,
  ): Record<string, any> {
    const project = otherShaderModuleProps.project;
    const mapSize = this.props.shadowMapSize ?? 2048;

    const shadowMap =
      this.shadowPass && this.props.enabled !== false
        ? this.shadowPass.getShadowMap()
        : this.dummyShadowMap!;

    if (!this.currentViewProjection || !shadowMap) {
      console.log(
        DBG,
        `getShaderModuleProps: fallback (no matrix=${!!this.currentViewProjection}, no shadowMap=${!shadowMap})`,
      );
      return {
        cityshadow: {
          project,
          useShadowMap: false,
          shadowMap: this.dummyShadowMap!,
          shadowMapSize: [mapSize, mapSize] as [number, number],
          viewProjectionMatrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          projectCenter: [0, 0, 0, 0],
          shadowColor: this.props.shadowColor ?? DEFAULT_SHADOW_COLOR,
        },
      };
    }

    const viewProjectionMatrix = this.currentViewProjection;
    const projectCenter: number[] = [0, 0, 0, 0];

    console.log(DBG, `getShaderModuleProps: useShadowMap=true layer=${_layer.id}`);
    return {
      cityshadow: {
        project,
        useShadowMap: this.props.enabled !== false,
        shadowMap,
        shadowMapSize: [mapSize, mapSize] as [number, number],
        viewProjectionMatrix: [...viewProjectionMatrix],
        projectCenter,
        shadowColor: this.props.shadowColor ?? DEFAULT_SHADOW_COLOR,
      },
    };
  }

  // ─── Light matrix calculation ─────────────────────────────────────────

  private _buildLightMatrix(viewport: Viewport): Matrix4 | null {
    const pixelUnprojectionMatrix = (viewport as any).pixelUnprojectionMatrix;
    if (!pixelUnprojectionMatrix) {
      console.warn(DBG, '_buildLightMatrix: no pixelUnprojectionMatrix');
      return null;
    }
    console.log(
      DBG,
      '_buildLightMatrix: pixelUnprojectionMatrix:',
      pixelUnprojectionMatrix.map((n: number) => n.toExponential(2)).join(', '),
    );
    console.log(
      DBG,
      '_buildLightMatrix: hasNaN=',
      pixelUnprojectionMatrix.some((n: number) => !Number.isFinite(n)),
    );

    const eye = new Vector3(this.lightDir).negate();
    const viewMatrix = new Matrix4().lookAt({ eye });

    const farZ = viewport.isGeospatial ? undefined : 1;
    const rawCorners: [number, number, number | undefined][] = [
      [0, 0, farZ],
      [viewport.width, 0, farZ],
      [0, viewport.height, farZ],
      [viewport.width, viewport.height, farZ],
      [0, 0, -1],
      [viewport.width, 0, -1],
      [0, viewport.height, -1],
      [viewport.width, viewport.height, -1],
    ];

    const corners = rawCorners.map(p => {
      const wc = this._screenToCommon(p, pixelUnprojectionMatrix);
      const vc = (viewport as any).center ?? [0, 0, 0];
      return [wc[0] - vc[0], wc[1] - vc[1], wc[2] - vc[2]];
    });

    const positions = corners.map(corner => viewMatrix.transform(corner));

    let minX = Math.min(...positions.map(p => p[0]));
    let maxX = Math.max(...positions.map(p => p[0]));
    let minY = Math.min(...positions.map(p => p[1]));
    let maxY = Math.max(...positions.map(p => p[1]));
    let minZ = Math.min(...positions.map(p => -p[2]));
    let maxZ = Math.max(...positions.map(p => -p[2]));

    // Enforce minimum frustum size for degenerate cases (high zoom)
    // where all screen corners map to essentially the same world point.
    const MIN_FRUSTUM = 2000; // meters (covers full city generation area)
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const halfSize = MIN_FRUSTUM / 2;
    if (maxX - minX < MIN_FRUSTUM) {
      minX = cx - halfSize;
      maxX = cx + halfSize;
    }
    if (maxY - minY < MIN_FRUSTUM) {
      minY = cy - halfSize;
      maxY = cy + halfSize;
    }
    if (maxZ - minZ < MIN_FRUSTUM) {
      const cz = (minZ + maxZ) / 2;
      minZ = cz - halfSize;
      maxZ = cz + halfSize;
    }

    const near = Math.max(0.1, minZ);
    const far = Math.max(maxZ, 10);

    console.log(
      DBG,
      `_buildLightMatrix: frustum x=[${minX.toExponential(2)}, ${maxX.toExponential(2)}] y=[${minY.toExponential(2)}, ${maxY.toExponential(2)}] z=[${minZ.toExponential(2)}, ${maxZ.toExponential(2)}] near=${near.toExponential(2)} far=${far.toExponential(2)}`,
    );
    console.log(DBG, `_buildLightMatrix: lightDir=[${this.lightDir.map(n => n.toFixed(3))}]`);

    const projectionMatrix = new Matrix4().ortho({
      left: minX,
      right: maxX,
      bottom: minY,
      top: maxY,
      near,
      far,
    });

    const result = projectionMatrix.multiplyRight(viewMatrix);

    // Log first few elements of the combined matrix
    const m = [...result];
    console.log(
      DBG,
      `_buildLightMatrix: result[0..7]=[${m
        .slice(0, 8)
        .map(n => n.toExponential(2))
        .join(', ')}]`,
    );

    return result;
  }

  /** Convert screen pixel coords to common space (inline pixelsToWorld) */
  private _screenToCommon(
    pixel: [number, number, number | undefined],
    pixelUnprojectionMatrix: number[],
  ): number[] {
    const [x, y, zVal] = pixel;
    const z = zVal ?? 0;
    const m = pixelUnprojectionMatrix;
    const v = [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
      m[3] * x + m[7] * y + m[11] * z + m[15],
    ];
    const w = v[3] || 1;
    const coord = [v[0] / w, v[1] / w, v[2] / w];
    if (Number.isFinite(zVal)) {
      return coord;
    }
    return [coord[0], coord[1], 0];
  }
}
