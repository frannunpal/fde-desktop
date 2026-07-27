/**
 * ScannerEffect — Post-processing effect for the scanner overlay.
 *
 * Adds a screen-space scan line (horizontal bar sweeping top-to-bottom),
 * subtle cyan/blue color grading, and vignette to the rendered scene.
 *
 * Wraps a luma.gl shader module in deck.gl's PostProcessEffect.
 * The time uniform auto-updates every frame via preRender() so the
 * scan line animates continuously.
 */

import { PostProcessEffect } from '@deck.gl/core';
import type { EffectContext } from '@deck.gl/core';

// ─── Shader module ──────────────────────────────────────────────────────────

const SCANNER_UNIFORM_BLOCK = /* glsl */ `
layout(std140) uniform scannerPostUniforms {
  float u_enabled;
  float u_intensity;
  float u_scanY;
  float u_scanSpeed;
  float u_time;
  vec3 u_scanColor;
} scannerPost;
`;

const scannerFs = /* glsl */ `
${SCANNER_UNIFORM_BLOCK}

vec4 scannerPost_filterColor_ext(vec4 color, vec2 texSize, vec2 texCoord) {
  if (scannerPost.u_enabled < 0.5) return color;

  // ── Scan line — horizontal bar sweeping top → bottom ─────────────────
  // texCoord.y goes 0 (top) → 1 (bottom). We sweep a bright bar.
  float lineY = fract(scannerPost.u_time * scannerPost.u_scanSpeed);
  float distToLine = abs(texCoord.y - lineY);
  // Wrapping: if the line goes off bottom, wrap back to top
  float wrappedDist = min(distToLine, 1.0 - distToLine);
  float scanGlow = smoothstep(0.08, 0.0, wrappedDist);

  // ── Color grading — subtle cyan/blue shift ───────────────────────────
  vec3 graded = color.rgb;
  // Slight blue shift in shadows, protect highlights
  float lum = dot(graded, vec3(0.299, 0.587, 0.114));
  vec3 blueShift = vec3(0.95, 0.98, 1.05);
  graded = mix(graded, graded * blueShift, scannerPost.u_intensity * 0.2 * (1.0 - lum));

  // ── Scan line glow ───────────────────────────────────────────────────
  vec3 scanCol = scannerPost.u_scanColor;
  graded += scanCol * scanGlow * scannerPost.u_intensity * 0.4;

  // ── Vignette ─────────────────────────────────────────────────────────
  vec2 center = texCoord - 0.5;
  float vignette = 1.0 - dot(center, center) * 0.5;
  graded *= mix(1.0, vignette, scannerPost.u_intensity * 0.3);

  return vec4(graded, color.a);
}
`;

const scannerModule = {
  name: 'scannerPost',
  fs: scannerFs,
  props: {} as Record<string, unknown>,
  uniformTypes: {
    u_enabled: 'f32',
    u_intensity: 'f32',
    u_scanY: 'f32',
    u_scanSpeed: 'f32',
    u_time: 'f32',
    u_scanColor: 'vec3<f32>',
  } as const,
  defaultUniforms: {
    u_enabled: 0,
    u_intensity: 0.5,
    u_scanY: 0,
    u_scanSpeed: 0.3,
    u_time: 0,
    u_scanColor: [0.0, 0.8, 1.0],
  },
  passes: [{ filter: true }],
};

// ─── ScannerEffect ──────────────────────────────────────────────────────────

const DEFAULT_PROPS = {
  u_enabled: 0,
  u_intensity: 0.5,
  u_scanY: 0,
  u_scanSpeed: 0.3,
  u_time: 0,
  u_scanColor: [0.0, 0.8, 1.0],
};

export class ScannerEffect extends PostProcessEffect<typeof scannerModule> {
  private startTime = 0;

  constructor(options?: { enabled?: boolean; intensity?: number; speed?: number }) {
    super(scannerModule, {
      ...DEFAULT_PROPS,
      u_enabled: options?.enabled ? 1 : 0,
      u_intensity: options?.intensity ?? 0.5,
      u_scanSpeed: options?.speed ?? 0.3,
    });
  }

  override setup(context: EffectContext): void {
    super.setup(context);
    this.startTime = performance.now();
  }

  override preRender(): void {
    const elapsed = (performance.now() - this.startTime) / 1000;
    this.setProps({
      ...this.props,
      u_time: elapsed,
    });
  }

  /** Toggle the effect on/off */
  setEnabled(enabled: boolean): void {
    this.setProps({ ...this.props, u_enabled: enabled ? 1 : 0 });
  }
}
