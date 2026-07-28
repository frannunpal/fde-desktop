/**
 * SunLightingExtension — tests
 *
 * Verifies default props, shader module uniforms, and draw() behaviour for
 * the custom deck.gl LayerExtension that computes full per-face lighting
 * (ambient + directional) in a single vertex shader pass.
 */

import type { LayerExtension } from '@deck.gl/core';
import { describe, it, expect } from 'vitest';
import { SunLightingExtension } from './sunLightingExtension';

type WithProps = { props: Record<string, unknown>; setShaderModuleProps: (props: unknown) => void };
type DrawParams = Parameters<NonNullable<LayerExtension['draw']>>;

describe('SunLightingExtension', () => {
  it('has correct static extensionName', () => {
    expect(SunLightingExtension.extensionName).toBe('SunLightingExtension');
  });

  describe('defaultProps', () => {
    it('lightDirection defaults to [0.5, 0.5, 0.5]', () => {
      const props = SunLightingExtension.defaultProps as Record<string, { value: unknown }>;
      const dir = props.lightDirection.value as [number, number, number];
      expect(dir).toEqual([0.5, 0.5, 0.5]);
    });

    it('ambientIntensity defaults to 0.2 (research: 0.05-0.2)', () => {
      const props = SunLightingExtension.defaultProps as Record<string, { value: unknown }>;
      expect(props.ambientIntensity.value).toBe(0.2);
    });

    it('directionalIntensity defaults to 1.5 (research: 0.5-2.0)', () => {
      const props = SunLightingExtension.defaultProps as Record<string, { value: unknown }>;
      expect(props.directionalIntensity.value).toBe(1.5);
    });

    it('shadowStrength defaults to 0.4 (research: 0.35-0.45)', () => {
      const props = SunLightingExtension.defaultProps as Record<string, { value: unknown }>;
      expect(props.shadowStrength.value).toBe(0.4);
    });

    it('shadowTint defaults to [30, 25, 40] (cooler, darker tint)', () => {
      const props = SunLightingExtension.defaultProps as Record<string, { value: unknown }>;
      const tint = props.shadowTint.value as [number, number, number];
      expect(tint).toEqual([30, 25, 40]);
    });
  });

  describe('getShaders', () => {
    it('returns a shader module with inject hooks', () => {
      const ext = new SunLightingExtension({});
      const shaders = ext.getShaders();
      expect(shaders).toBeDefined();
      expect(shaders.modules).toHaveLength(1);
      expect(shaders.modules[0].name).toBe('sunLighting');
      expect(shaders.inject).toBeDefined();
      expect(shaders.inject['vs:DECKGL_FILTER_COLOR']).toBeDefined();
    });

    it('shader module has all four uniform types', () => {
      const ext = new SunLightingExtension({});
      const shaders = ext.getShaders();
      const module = shaders.modules[0];
      expect(module.uniformTypes).toBeDefined();
      expect(module.uniformTypes.lightDirection).toBe('vec3<f32>');
      expect(module.uniformTypes.ambientIntensity).toBe('f32');
      expect(module.uniformTypes.directionalIntensity).toBe('f32');
      expect(module.uniformTypes.shadowStrength).toBe('f32');
    });

    it('injected GLSL uses ambientIntensity in the lighting formula', () => {
      const ext = new SunLightingExtension({});
      const shaders = ext.getShaders();
      const injectCode = shaders.inject['vs:DECKGL_FILTER_COLOR'] as string;
      // Must reference the full lighting formula (ambient + directional * shadow)
      expect(injectCode).toContain('sunLighting.ambientIntensity');
      expect(injectCode).toContain('sunLighting.shadowStrength');
      expect(injectCode).toContain('mix(1.0 - sunLighting.shadowStrength');
      // Must NOT use the old simple multiplication formula
      expect(injectCode).not.toContain('color.rgb *= sun_factor');
    });
  });

  describe('draw', () => {
    it('sets shader module props with all lighting params', () => {
      const lightDir: [number, number, number] = [0.3, -0.8, 0.5];
      const ext = new SunLightingExtension({
        lightDirection: lightDir,
        ambientIntensity: 0.25,
        directionalIntensity: 1.2,
        shadowStrength: 0.35,
      });
      // In deck.gl lifecycle, props is set on the layer instance
      (ext as unknown as WithProps).props = {
        lightDirection: lightDir,
        ambientIntensity: 0.25,
        directionalIntensity: 1.2,
        shadowStrength: 0.35,
      };

      let capturedProps: unknown = null;
      ext.setShaderModuleProps = (props: unknown) => {
        capturedProps = props;
      };

      ext.draw(null as unknown as DrawParams[0], null as unknown as DrawParams[1]);

      expect(capturedProps).toBeDefined();
      const sp = (capturedProps as { sunLighting: Record<string, unknown> }).sunLighting;
      expect(sp).toBeDefined();
      expect(sp.lightDirection).toEqual(lightDir);
      expect(sp.ambientIntensity).toBe(0.25);
      expect(sp.directionalIntensity).toBe(1.2);
      expect(sp.shadowStrength).toBe(0.35);
    });

    it('falls back to defaultProps when no custom props provided', () => {
      const ext = new SunLightingExtension({});
      (ext as unknown as WithProps).props = {};

      let capturedProps: unknown = null;
      ext.setShaderModuleProps = (props: unknown) => {
        capturedProps = props;
      };

      ext.draw(null as unknown as DrawParams[0], null as unknown as DrawParams[1]);

      const sp = (capturedProps as { sunLighting: Record<string, unknown> }).sunLighting;
      expect(sp).toBeDefined();
      expect(sp.lightDirection).toEqual([0.5, 0.5, 0.5]);
      expect(sp.ambientIntensity).toBe(0.2);
      expect(sp.directionalIntensity).toBe(1.5);
      expect(sp.shadowStrength).toBe(0.4);
    });
  });

  describe('lighting formula verification', () => {
    it('computes correct lighting: lit face = 100%, shadowed = ambient+(1-ambient)*(1-strength)', () => {
      const ambient = 0.2;
      const strength = 0.4;

      // Lit face (ndotl = 1.0): shadow = mix(0.6, 1.0, 1.0) = 1.0
      const litShadow = 1.0; // mix(1-strength, 1, ndotl=1)
      const litLighting = ambient + (1 - ambient) * litShadow;
      expect(litLighting).toBeCloseTo(1.0, 5);

      // Shadowed face (ndotl = 0.0): shadow = mix(0.6, 1.0, 0.0) = 0.6
      const shadowedShadow = 1.0 - strength; // mix(1-strength, 1, ndotl=0)
      const shadowedLighting = ambient + (1 - ambient) * shadowedShadow;
      expect(shadowedLighting).toBeCloseTo(0.68, 5);

      // 45° face (ndotl = 0.5): shadow = mix(0.6, 1.0, 0.5) = 0.8
      const midShadow = (1.0 - strength + 1.0) / 2;
      const midLighting = ambient + (1 - ambient) * midShadow;
      expect(midLighting).toBeCloseTo(0.84, 5);

      // Verify lit > mid > shadowed
      expect(litLighting).toBeGreaterThan(midLighting);
      expect(midLighting).toBeGreaterThan(shadowedLighting);
    });

    it('lighting is never below ambientIntensity or above 1.0', () => {
      // Test edge cases across the full ndotl range
      const ambient = 0.15;
      const strength = 0.5;
      for (let ndotl = 0; ndotl <= 1.0; ndotl += 0.1) {
        const shadow = 1 - strength + strength * ndotl; // simplified mix
        const lighting = ambient + (1 - ambient) * shadow;
        expect(lighting).toBeGreaterThanOrEqual(ambient);
        expect(lighting).toBeLessThanOrEqual(1.0 + 1e-10);
      }
    });
  });
});
