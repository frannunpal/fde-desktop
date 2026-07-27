/**
 * ScannerLayer — Custom deck.gl Layer for full-screen scanner overlay.
 *
 * Renders a transparent full-screen quad on top of all other layers with:
 *  - Scan line (horizontal bar sweeping top → bottom)
 *  - Subtle cyan/blue color tint
 *  - Vignette
 *
 * Uses blending so the map and buildings show through underneath.
 * Compatible with both MapLibre and Mapbox basemaps.
 */

import type { LayerProps } from '@deck.gl/core';
import { Layer, picking, project32 } from '@deck.gl/core';
import { Model, Geometry } from '@luma.gl/engine';

const scannerVs = `#version 300 es
in vec2 positions;
in vec2 texCoords;
out vec2 vTexCoord;
void main() {
  gl_Position = vec4(positions, 0.0, 1.0);
  vTexCoord = texCoords;
}
`;

const scannerFs = `#version 300 es
precision highp float;

in vec2 vTexCoord;
out vec4 fragColor;

uniform float u_enabled;
uniform float u_intensity;
uniform float u_scanSpeed;
uniform float u_time;
uniform vec3 u_scanColor;

void main() {
  if (u_enabled < 0.5) {
    fragColor = vec4(0.0);
    return;
  }

  // Scan line — horizontal bar sweeping top (0) → bottom (1)
  float lineY = fract(u_time * u_scanSpeed);
  float distToLine = abs(vTexCoord.y - lineY);
  float wrappedDist = min(distToLine, 1.0 - distToLine);
  float scanGlow = smoothstep(0.08, 0.0, wrappedDist);

  // Vignette
  vec2 center = vTexCoord - 0.5;
  float vig = 1.0 - dot(center, center) * 0.5;

  // Combine: scan line glow + vignette edge tint
  vec3 col = u_scanColor * scanGlow * u_intensity * 0.5;
  col += (1.0 - vig) * u_scanColor * u_intensity * 0.08;

  fragColor = vec4(col, scanGlow * u_intensity * 0.3);
}
`;

export interface ScannerLayerProps extends LayerProps {
  enabled?: boolean;
  intensity?: number;
  scanSpeed?: number;
  scanColor?: [number, number, number];
}

const defaultProps = {
  enabled: { type: 'boolean', value: false },
  intensity: { type: 'number', value: 0.5, min: 0, max: 1 },
  scanSpeed: { type: 'number', value: 0.3, min: 0.05, max: 3 },
  scanColor: { type: 'array', value: [0.0, 0.8, 1.0] as [number, number, number] },
};

export class ScannerLayer extends Layer<ScannerLayerProps> {
  static layerName = 'ScannerLayer';
  static defaultProps = defaultProps as any;

  initializeState(): void {
    const { device } = this.context;

    const model = new Model(device, {
      id: 'scanner-overlay',
      vs: scannerVs,
      fs: scannerFs,
      geometry: new Geometry({
        topology: 'triangle-strip',
        attributes: {
          positions: { value: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), size: 2 },
          texCoords: { value: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), size: 2 },
        },
        vertexCount: 4,
      }),
      parameters: {
        depthWriteEnabled: false,
        depthCompare: 'always',
        blend: true,
        blendColorSrcFactor: 'src-alpha',
        blendColorDstFactor: 'one-minus-src-alpha',
        blendAlphaSrcFactor: 'one',
        blendAlphaDstFactor: 'one-minus-src-alpha',
      },
      modules: [project32, picking],
    });

    this.setState({ model });
  }

  draw(_params: any): void {
    const { enabled, intensity, scanSpeed, scanColor } = this.props;
    const now = performance.now() / 1000;

    const model = this.state.model as Model;
    (model as any).shaderInputs?.setProps({
      u_enabled: enabled ? 1 : 0,
      u_intensity: intensity ?? 0.5,
      u_scanSpeed: scanSpeed ?? 0.3,
      u_time: now,
      u_scanColor: (scanColor as [number, number, number]) ?? [0.0, 0.8, 1.0],
    });
    model.draw(this.context.renderPass);
  }
}
