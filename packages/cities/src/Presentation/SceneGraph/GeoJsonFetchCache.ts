/**
 * GeoJsonFetchCache — In-memory cache for fetched GeoJSON URLs
 *
 * Used by custom-geojson schema's toThreeJsObjects to convert
 * remote GeoJSON data to THREE.js objects.
 *
 * The cache is pre-populated by the caller (buildThreeJsLights or
 * a processing queue task) so toThreeJsObjects can run synchronously.
 */
import type { FeatureCollection } from 'geojson';

const cache = new Map<string, FeatureCollection | null>();

/**
 * Fetch a GeoJSON URL and cache the result.
 * Returns null on failure (logged to console).
 */
export async function fetchGeoJson(url: string): Promise<FeatureCollection | null> {
  if (cache.has(url)) return cache.get(url) ?? null;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`[GeoJsonFetchCache] HTTP ${response.status} for ${url}`);
      cache.set(url, null);
      return null;
    }
    const data = (await response.json()) as FeatureCollection;
    cache.set(url, data);
    return data;
  } catch (err) {
    console.warn(`[GeoJsonFetchCache] Fetch failed for ${url}:`, err);
    cache.set(url, null);
    return null;
  }
}

/**
 * Get cached GeoJSON data without fetching.
 * Returns null if not yet fetched or if fetch failed.
 */
export function getCachedGeoJson(url: string): FeatureCollection | null {
  const entry = cache.get(url);
  return entry === undefined ? null : entry;
}

/**
 * Pre-populate the cache with already-fetched data.
 * Useful when the caller fetches asynchronously via processing queue.
 */
export function setCachedGeoJson(url: string, data: FeatureCollection | null): void {
  cache.set(url, data);
}

/** Clear the entire cache */
export function clearGeoJsonCache(): void {
  cache.clear();
}
