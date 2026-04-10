/**
 * @fde-desktop/cities
 *
 * Procedural city generator for FDE Desktop
 *
 * @example
 * ```typescript
 * import { registerCitiesApp, MapGenerationService } from '@fde-desktop/cities';
 *
 * // Register the app in the desktop
 * registerCitiesApp();
 *
 * // Or use programmatically
 * const service = new MapGenerationService();
 * const result = await service.generate({ seed: 'Tokyo', width: 800, height: 600 });
 * ```
 */

// Domain
export * from './domain';

// Application
export * from './application';