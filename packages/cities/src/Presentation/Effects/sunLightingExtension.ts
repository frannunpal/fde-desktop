/**
 * SunLightingExtension — deck.gl LayerExtension for full per-face lighting.
 *
 * Computes TOTAL per-face lighting (ambient + directional) in a single vertex
 * shader pass, replacing deck.gl's built-in LightingEffect for layers using
 * this extension.
 *
 * Formula (vertex shader):
 *   lighting = ambientIntensity + (1 - ambientIntensity) * mix(1-shadowStrength, 1, dot(n, L))
 *   color.rgb *= lighting
 *
 * This ensures:
 *   - Lit faces receive full color (100% when ndotl=1)
 *   - Shadowed faces receive ambientIntensity + (1-ambientIntensity)*(1-shadowStrength)
 *   - Smooth transitions via the mix function
 *
 * Usage requires material = { ambient: 0, diffuse: 0, shininess: 0 } on the layer
 * to neutralize deck.gl's built-in lighting and avoid double-application.
 */

import { LayerExtension } from '@deck.gl/core';

// ─── Shader module ─────────────────────────────────────────────────────────

const sunLightingModule = {
  name: 'sunLighting',
  vs: /* glsl */ `
layout(std140) uniform sunLightingUniforms {
  vec3 lightDirection;
  float ambientIntensity;
  float directionalIntensity;
  float shadowStrength;
} sunLighting;
`,
  fs: /* glsl */ `
layout(std140) uniform sunLightingUniforms {
  vec3 lightDirection;
  float ambientIntensity;
  float directionalIntensity;
  float shadowStrength;
} sunLighting;
`,
  uniformTypes: {
    lightDirection: 'vec3<f32>',
    ambientIntensity: 'f32',
    directionalIntensity: 'f32',
    shadowStrength: 'f32',
  } as const,
};

// ─── Types ─────────────────────────────────────────────────────────────────

export type SunLightingExtensionOptions = {
  /** Normalised direction FROM surface TOWARDS the sun */
  lightDirection?: [number, number, number];
  /** Base ambient light level (0-1) — minimum brightness in shadows */
  ambientIntensity?: number;
  /** Directional light intensity multiplier */
  directionalIntensity?: number;
  /** How much shadows darken the surface (0=none, 1=fully black) */
  shadowStrength?: number;
  /** Color tint for shadowed areas (deprecated, kept for API compatibility) */
  shadowTint?: [number, number, number];
};

// ─── Defaults ──────────────────────────────────────────────────────────────

const defaultProps = {
  lightDirection: { type: 'array', value: [0.5, 0.5, 0.5] as [number, number, number] },
  ambientIntensity: { type: 'number', value: 0.2 }, // Research: 0.05-0.2
  directionalIntensity: { type: 'number', value: 1.5 }, // Research: 0.5-2.0
  shadowStrength: { type: 'number', value: 0.4 },
  shadowTint: { type: 'array', value: [30, 25, 40] as [number, number, number] },
};

// ─── Extension ─────────────────────────────────────────────────────────────

export class SunLightingExtension extends LayerExtension<SunLightingExtensionOptions> {
  static defaultProps = defaultProps;
  static extensionName = 'SunLightingExtension';

  getShaders(): any {
    return {
      modules: [sunLightingModule],
      inject: {
        // SolidPolygonLayer calls DECKGL_FILTER_COLOR in the vertex shader
        // after geometry.normal is set. Compute TOTAL lighting per-face here,
        // replacing deck.gl's built-in LightingEffect.
        'vs:DECKGL_FILTER_COLOR': `
          {
            float sun_normalLen = length(geometry.normal);
            if (sun_normalLen > 0.0001) {
              vec3 sun_n = geometry.normal / sun_normalLen;

              // Directional contribution (diffuse)
              float sun_ndotl = max(dot(sun_n, normalize(sunLighting.lightDirection)), 0.0);

              // Shadow strength modulates the directional part in shadowed areas
              float sun_shadow = mix(1.0 - sunLighting.shadowStrength, 1.0, sun_ndotl);

              // Total lighting: ambient base + directional part modulated by shadow
              // Formula ensures lit face = 100%, shadowed face = ambient + (1-ambient)*(1-strength)
              float sun_lighting = sunLighting.ambientIntensity + (1.0 - sunLighting.ambientIntensity) * sun_shadow;

              color.rgb *= sun_lighting;
            }
          }
        `,
      },
    };
  }

  draw(this: any, _params: unknown, _extension: SunLightingExtension): void {
    const lightDirection: [number, number, number] =
      this.props.lightDirection ?? defaultProps.lightDirection.value;
    const ambientIntensity: number =
      this.props.ambientIntensity ?? defaultProps.ambientIntensity.value;
    const directionalIntensity: number =
      this.props.directionalIntensity ?? defaultProps.directionalIntensity.value;
    const shadowStrength: number =
      this.props.shadowStrength ?? defaultProps.shadowStrength.value;

    const sunProps = {
      sunLighting: { lightDirection, ambientIntensity, directionalIntensity, shadowStrength },
    };

    const models: any[] = this.getModels ? this.getModels() : [];
    if (models.length > 0) {
      for (const model of models) {
        model.shaderInputs?.setProps(sunProps);
      }
    } else {
      this.setShaderModuleProps(sunProps);
    }
  }
}
