/**
 * MapOverlay - Tooltip, loading, progress, and seed indicator overlays
 */
import { type FC } from 'react';

export interface BuildingFeatureProperties {
  buildingId: string;
  height: number;
  roofType: string;
  color: string;
  neighbourhoodId: string | null;
  name: string;
  area: number;
}

export interface MapOverlayProps {
  mapLoaded: boolean;
  tooltip: BuildingFeatureProperties | null;
  generationStatus: string;
  generationPhase: string;
  generationProgress: number;
  seed: string;
}

const overlayBase: React.CSSProperties = {
  position: 'absolute',
  fontFamily: 'sans-serif',
};

const MapOverlay: FC<MapOverlayProps> = ({
  mapLoaded,
  tooltip,
  generationStatus,
  generationPhase,
  generationProgress,
  seed,
}) => (
  <>
    {/* Loading indicator */}
    {!mapLoaded && (
      <div
        style={{
          ...overlayBase,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: '#fff',
        }}
      >
        Loading map...
      </div>
    )}

    {/* Tooltip */}
    {tooltip && (
      <div
        style={{
          ...overlayBase,
          top: 10,
          left: 10,
          background: 'rgba(30, 30, 40, 0.9)',
          color: '#fff',
          padding: '8px 12px',
          borderRadius: 4,
          fontSize: 12,
          pointerEvents: 'none',
          zIndex: 1000,
        }}
      >
        <strong>{tooltip.buildingId}</strong>
        <br />
        Height: {tooltip.height.toFixed(1)}m | Roof: {tooltip.roofType}
      </div>
    )}

    {/* Status overlay */}
    {generationStatus === 'generating' && (
      <div
        style={{
          ...overlayBase,
          bottom: 20,
          left: 20,
          background: 'rgba(30, 30, 40, 0.85)',
          color: '#fff',
          padding: '12px 16px',
          borderRadius: 8,
          fontSize: 13,
        }}
      >
        <div style={{ marginBottom: 4 }}>
          {generationPhase}: {(generationProgress * 100).toFixed(0)}%
        </div>
        <div
          style={{
            width: 150,
            height: 4,
            background: '#444',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${generationProgress * 100}%`,
              height: '100%',
              background: '#4CAF50',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>
    )}

    {/* Seed indicator */}
    <div
      style={{
        ...overlayBase,
        bottom: 10,
        right: 10,
        background: 'rgba(30, 30, 40, 0.7)',
        color: '#aaa',
        padding: '4px 8px',
        borderRadius: 4,
        fontSize: 11,
      }}
    >
      seed: {seed}
    </div>
  </>
);

export default MapOverlay;
