/**
 * ViewState — Map camera state (longitude, latitude, zoom, pitch, bearing)
 *
 * Shared type used by map controls hooks, stores, and flyTo targets.
 */
export interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}
