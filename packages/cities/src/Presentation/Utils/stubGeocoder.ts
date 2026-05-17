/**
 * stubGeocoder — stub implementation of deck.gl's Geocoder interface
 *
 * Returns no results. In the future this will connect to Mapbox Geocoding API
 * or a similar service.
 */

import type { Geocoder } from '@deck.gl/widgets';

export const stubGeocoder: Geocoder = {
  name: 'stub',
  requiresApiKey: false,
  placeholderLocation: 'Search for a location...',
  async geocode(_address: string, _apiKey: string): Promise<{ longitude: number; latitude: number } | null> {
    return null; // no results yet
  },
};
