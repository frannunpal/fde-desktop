/**
 * BuildingHighlight - Highlighted building mesh for selection/hover
 *
 * Renders a single building with highlight effect using ExtrudeGeometry.
 * No DoubleSide needed — normals from ExtrudeGeometry point correctly outward.
 */

import { type FC, useMemo } from 'react';
import { Color } from 'three';
import { BuildingMeshBuilder } from '../../../Infrastructure/Adapters/BuildingMeshBuilder';
import type { Building } from '../../../Domain/Entities';

// ============================================================================
// Types
// ============================================================================

export interface BuildingHighlightProps {
  building: Building | null;
  colorHex: string;
  highlightType: 'select' | 'hover';
}

// Singleton mesh builder
const meshBuilder = new BuildingMeshBuilder();

// ============================================================================
// Component
// ============================================================================

export const BuildingHighlight: FC<BuildingHighlightProps> = ({
  building,
  colorHex,
  highlightType,
}) => {
  const geometry = useMemo(() => {
    if (!building) return null;
    try {
      return meshBuilder.build(building.footprint, building.height, 'flat');
    } catch (err) {
      console.warn('[BuildingHighlight] Failed to build geometry:', err);
      return null;
    }
  }, [building]);

  const highlightColor = useMemo(() => {
    const baseColor = new Color(colorHex);
    const hsl = { h: 0, s: 0, l: 0 };
    baseColor.getHSL(hsl);

    if (highlightType === 'select') {
      return new Color().setHSL(hsl.h, Math.min(hsl.s * 1.5, 1), Math.min(hsl.l * 1.2, 0.9));
    }
    return new Color().setHSL(hsl.h, Math.min(hsl.s * 1.2, 1), Math.min(hsl.l * 1.1, 0.85));
  }, [colorHex, highlightType]);

  if (!building || !geometry) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={highlightColor}
        emissive={highlightType === 'select' ? '#333333' : '#111111'}
        emissiveIntensity={highlightType === 'select' ? 0.3 : 0.1}
        roughness={0.5}
        metalness={0.1}
      />
    </mesh>
  );
};

// ============================================================================
// Multi-Highlight Component
// ============================================================================

export interface BuildingHighlightsProps {
  selectedBuilding: Building | null;
  hoveredBuilding: Building | null;
  colorHex: string;
}

export const BuildingHighlights: FC<BuildingHighlightsProps> = ({
  selectedBuilding,
  hoveredBuilding,
  colorHex,
}) => {
  return (
    <>
      {hoveredBuilding && hoveredBuilding !== selectedBuilding && (
        <BuildingHighlight building={hoveredBuilding} colorHex={colorHex} highlightType="hover" />
      )}
      {selectedBuilding && (
        <BuildingHighlight building={selectedBuilding} colorHex={colorHex} highlightType="select" />
      )}
    </>
  );
};
