/**
 * ShadowLayerExtension — deck.gl LayerExtension to enable shadow support
 * on primitive layers (GeoJsonLayer, PolygonLayer, etc.).
 *
 * This extension:
 *   1. Sets `shadowEnabled: true` by default (required by ShadowPass)
 *   2. Signals that the layer should participate in shadow rendering
 *
 * The actual shader code is injected globally by the cityshadow shader module
 * (registered via _addDefaultShaderModule in ShadowMapEffect).
 *
 * Usage:
 * ```ts
 * import { ShadowLayerExtension } from '../../Effects';
 *
 * new GeoJsonLayer({
 *   extensions: [new ShadowLayerExtension()],
 * })
 * ```
 */

import { LayerExtension } from '@deck.gl/core';
import type { UpdateParameters } from '@deck.gl/core';

export type ShadowLayerExtensionOptions = {
  /** Receive shadows (default: true) */
  receiveShadow?: boolean;
  /** Cast shadows (default: true) */
  castShadow?: boolean;
};

const defaultProps = {
  shadowEnabled: { type: 'boolean', value: true },
  receiveShadow: { type: 'boolean', value: true },
  castShadow: { type: 'boolean', value: true },
};

export class ShadowLayerExtension extends LayerExtension<ShadowLayerExtensionOptions> {
  static defaultProps = defaultProps;
  static extensionName = 'ShadowLayerExtension';

  getShaders(this: any): any {
    return null;
  }

  initializeState(this: any, _context: any, _extension: any): void {
    // Ensure shadowEnabled defaults to true
    if (this.props.shadowEnabled === undefined) {
      this.setLayerProp('shadowEnabled', true);
    }
  }

  updateState(this: any, _params: UpdateParameters<any>, _extension: any): void {
    // shadowEnabled is handled by deck.gl's render pipeline
  }
}
