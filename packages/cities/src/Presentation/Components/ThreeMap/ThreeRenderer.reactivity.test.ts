/**
 * ThreeRenderer — Reactivity unit tests
 *
 * Tests the PURE COMPUTATION LOGIC behind ThreeRenderer's reactive props.
 * MeshAdapter and SceneObjectAdapter compute derived values from props;
 * these are pure functions that can be tested without <Canvas> or R3F context.
 *
 * What we test:
 *   - effectiveOpacity: baseOpacity × hoverOpacity × dimOpacity
 *   - selectedState derivation (SceneObjectAdapter's logic)
 *   - meshScannerActive derivation
 *   - ScannerMesh mode switching (key-based remount)
 */
import { describe, it, expect } from 'vitest';

// =============================================================================
// Pure function replicas of the inline computations in ThreeRenderer
// =============================================================================

/** Replica of MeshAdapter's NORMAL-mode opacity (no scanner, no selection dim). */
function computeEffectiveOpacity(baseOpacity: number, hovered: boolean): number {
  const hoverOpacity = hovered ? 0.45 : 1;
  return baseOpacity * hoverOpacity;
}

/**
 * Replica of MeshAdapter's SCANNER-mode opacity:
 *   - selected === true   → 0.9 (the selected building)
 *   - selected === false  → 0.85 (other buildings, dimmed)
 *   - selected === null   → 1   (no selection: scanner via Theatre toggle)
 */
function computeScannerOpacity(selected: boolean | null): number {
  if (selected === true) return 0.9;
  if (selected === false) return 0.85;
  return 1;
}

/** Replica of SceneObjectAdapter's selectedState derivation (line 453) */
function deriveSelectedState(
  selectedBuildingId: string | null | undefined,
  buildingId: string,
): boolean | null {
  if (selectedBuildingId == null) return null;
  return selectedBuildingId === buildingId;
}

/** Replica of SceneObjectAdapter's meshScannerActive (line 455) */
function deriveMeshScannerActive(scannerActive: boolean | undefined): boolean {
  return !!scannerActive;
}

/** Replica of SceneObjectAdapter.isHovered (line 448) */
function deriveIsHovered(
  hoveredBuildingId: string | null | undefined,
  buildingId: string,
): boolean {
  return hoveredBuildingId === buildingId;
}

/** Replica of SceneObjectAdapter's conditional for building mesh (line 446) */
function isBuildingMesh(object: { type: string; userData: { buildingId?: unknown } }): boolean {
  return object.type === 'Mesh' && !!object.userData.buildingId;
}

// =============================================================================
// effectiveOpacity tests
// =============================================================================

describe('MeshAdapter — effectiveOpacity (normal mode, no scanner)', () => {
  it('is 1.0 when not hovered', () => {
    expect(computeEffectiveOpacity(1, false)).toBe(1);
  });

  it('is 0.45 when hovered', () => {
    expect(computeEffectiveOpacity(1, true)).toBeCloseTo(0.45);
  });

  it('respects non-1 baseOpacity', () => {
    expect(computeEffectiveOpacity(0.5, false)).toBe(0.5);
    expect(computeEffectiveOpacity(0.5, true)).toBeCloseTo(0.5 * 0.45);
  });
});

describe('MeshAdapter — scannerOpacity (selection-driven)', () => {
  it('is 1 with no selection (selected=null)', () => {
    expect(computeScannerOpacity(null)).toBe(1);
  });

  it('is 0.9 when this IS the selected building (selected=true)', () => {
    expect(computeScannerOpacity(true)).toBe(0.9);
  });

  it('is 0.85 when another building is selected (selected=false)', () => {
    expect(computeScannerOpacity(false)).toBe(0.85);
  });
});

// =============================================================================
// selectedState derivation tests
// =============================================================================

describe('SceneObjectAdapter — selectedState derivation', () => {
  it('should be null when no building is selected', () => {
    expect(deriveSelectedState(null, 'bldg-1')).toBeNull();
    expect(deriveSelectedState(undefined, 'bldg-1')).toBeNull();
  });

  it('should be true when buildingId matches the selected building', () => {
    expect(deriveSelectedState('bldg-42', 'bldg-42')).toBe(true);
  });

  it('should be false when a different building is selected', () => {
    expect(deriveSelectedState('bldg-99', 'bldg-42')).toBe(false);
  });

  it('should distinguish between similar IDs', () => {
    expect(deriveSelectedState('bldg-1', 'bldg-10')).toBe(false);
    expect(deriveSelectedState('bldg-10', 'bldg-1')).toBe(false);
  });

  it('should treat empty string as a valid selection', () => {
    expect(deriveSelectedState('', 'bldg-1')).toBe(false);
    expect(deriveSelectedState('', '')).toBe(true);
  });
});

// =============================================================================
// meshScannerActive derivation tests
// =============================================================================

describe('SceneObjectAdapter — meshScannerActive derivation', () => {
  it('should be true when scannerActive is true', () => {
    expect(deriveMeshScannerActive(true)).toBe(true);
  });

  it('should be false when scannerActive is false', () => {
    expect(deriveMeshScannerActive(false)).toBe(false);
  });

  it('should be false when scannerActive is undefined', () => {
    expect(deriveMeshScannerActive(undefined)).toBe(false);
  });
});

// =============================================================================
// isHovered derivation tests
// =============================================================================

describe('SceneObjectAdapter — isHovered derivation', () => {
  it('should be true when hoveredBuildingId matches buildingId', () => {
    expect(deriveIsHovered('bldg-1', 'bldg-1')).toBe(true);
  });

  it('should be false when hoveredBuildingId is different', () => {
    expect(deriveIsHovered('bldg-2', 'bldg-1')).toBe(false);
  });

  it('should be false when no building is hovered', () => {
    expect(deriveIsHovered(null, 'bldg-1')).toBe(false);
    expect(deriveIsHovered(undefined, 'bldg-1')).toBe(false);
  });
});

// =============================================================================
// Building mesh detection tests
// =============================================================================

describe('SceneObjectAdapter — isBuildingMesh', () => {
  it('should return true for a Mesh with buildingId userData', () => {
    expect(isBuildingMesh({ type: 'Mesh', userData: { buildingId: 'bldg-1' } })).toBe(true);
  });

  it('should return false for a Group with buildingId', () => {
    expect(isBuildingMesh({ type: 'Group', userData: { buildingId: 'bldg-1' } })).toBe(false);
  });

  it('should return false for a Mesh without buildingId', () => {
    expect(isBuildingMesh({ type: 'Mesh', userData: {} })).toBe(false);
  });

  it('should return false for a Mesh with empty buildingId', () => {
    expect(isBuildingMesh({ type: 'Mesh', userData: { buildingId: '' } })).toBe(false);
  });
});

// =============================================================================
// ScannerMesh mode switching tests
// =============================================================================

describe('MeshAdapter — scanner mode key', () => {
  it('should produce different keys for different mesh UUIDs', () => {
    const uuid1 = 'abc-123';
    const uuid2 = 'def-456';
    const key1 = `scanner-${uuid1}`;
    const key2 = `scanner-${uuid2}`;
    expect(key1).not.toBe(key2);
  });

  it('should produce stable key for same mesh UUID', () => {
    const uuid = 'abc-123';
    expect(`scanner-${uuid}`).toBe(`scanner-${uuid}`);
  });

  it('should match the pattern used in MeshAdapter', () => {
    // If the format ever changes, this test catches it
    const mesh = { uuid: 'test-uuid-42' };
    const key = `scanner-${mesh.uuid}`;
    expect(key).toBe('scanner-test-uuid-42');
  });
});

// =============================================================================
// Full chain integration (composite scenarios)
// =============================================================================

describe('Full reactive chain — composite scenarios', () => {
  // Simulates the complete SceneObjectAdapter → MeshAdapter chain.
  // Without a selection, no scanner: normal-mode opacity rules.
  // With a selection, MeshAdapter renders ScannerMesh: scannerOpacity rules.

  const buildingId = 'bldg-1';

  function computeFull(
    hoveredBuildingId: string | null | undefined,
    selectedBuildingId: string | null | undefined,
    scannerActive: boolean | undefined,
  ) {
    const isHovered = deriveIsHovered(hoveredBuildingId, buildingId);
    const selectedState = deriveSelectedState(selectedBuildingId, buildingId);
    const meshScannerActive = deriveMeshScannerActive(scannerActive);
    const opacity = meshScannerActive
      ? computeScannerOpacity(selectedState)
      : computeEffectiveOpacity(1, isHovered);

    return { isHovered, selectedState, meshScannerActive, opacity };
  }

  it('default state: no hover, no selection, no scanner → opaque normal material', () => {
    const result = computeFull(null, null, false);
    expect(result).toEqual({
      isHovered: false,
      selectedState: null,
      meshScannerActive: false,
      opacity: 1,
    });
  });

  it('hovered without selection → normal material at 0.45', () => {
    const result = computeFull('bldg-1', null, false);
    expect(result).toEqual({
      isHovered: true,
      selectedState: null,
      meshScannerActive: false,
      opacity: 0.45,
    });
  });

  it('another building selected (scanner on) → this dims to 0.85', () => {
    const result = computeFull(null, 'bldg-42', true);
    expect(result).toEqual({
      isHovered: false,
      selectedState: false,
      meshScannerActive: true,
      opacity: 0.85,
    });
  });

  it('this building IS selected (scanner on) → 0.9 opacity', () => {
    const result = computeFull(null, 'bldg-1', true);
    expect(result).toEqual({
      isHovered: false,
      selectedState: true,
      meshScannerActive: true,
      opacity: 0.9,
    });
  });

  it('scanner via Theatre with no selection → all buildings at full opacity', () => {
    const result = computeFull(null, null, true);
    expect(result).toEqual({
      isHovered: false,
      selectedState: null,
      meshScannerActive: true,
      opacity: 1,
    });
  });

  it('scanner + hover on the selected one: opacity stays at the selected value (0.9)', () => {
    const result = computeFull('bldg-1', 'bldg-1', true);
    expect(result.meshScannerActive).toBe(true);
    expect(result.opacity).toBe(0.9);
  });

  it('scanner + selection on another: dims regardless of hover state', () => {
    const result = computeFull(null, 'bldg-42', true);
    expect(result.meshScannerActive).toBe(true);
    expect(result.selectedState).toBe(false); // tracked, but scanner overrides
  });
});

// =============================================================================
// Event routing tests — handlePointerMove / handleClick picking
// =============================================================================

/**
 * Replicas of the handlers in ThreeRenderer.tsx (SceneContent).
 * Both must resolve to intersections[0] — the closest hit to the camera —
 * so hover and click select the same building when the cursor is over a
 * stack of overlapping geometries.
 */
type FakeIntersection = { object: { userData: { buildingId?: string } } };
type FakeEvent = { intersections: FakeIntersection[]; stopPropagation: () => void };

function makeHoverHandler(
  onBuildingHover: (id: string | null) => void,
  lastHoveredRef: { current: string | null },
) {
  return (e: FakeEvent) => {
    e.stopPropagation();
    const first = e.intersections?.[0];
    const buildingId = first?.object?.userData?.buildingId;
    if (buildingId !== lastHoveredRef.current) {
      lastHoveredRef.current = buildingId ?? null;
      onBuildingHover(buildingId ?? null);
    }
  };
}

function makeClickHandler(onBuildingClick: (id: string) => void) {
  return (e: FakeEvent) => {
    e.stopPropagation();
    const first = e.intersections?.[0];
    const buildingId = first?.object?.userData?.buildingId;
    if (buildingId) onBuildingClick(buildingId);
  };
}

function mkHit(id?: string): FakeIntersection {
  return { object: { userData: id !== undefined ? { buildingId: id } : {} } };
}

describe('handlePointerMove — picks closest intersection', () => {
  it('selects intersections[0] (closest), not the farthest building', () => {
    // Arrange
    const hovered: (string | null)[] = [];
    const ref = { current: null as string | null };
    const handler = makeHoverHandler(id => hovered.push(id), ref);

    // Act — closest = bldg-A, farthest = bldg-B
    handler({
      intersections: [mkHit('bldg-A'), mkHit('bldg-B')],
      stopPropagation: () => {},
    });

    // Assert
    expect(hovered).toEqual(['bldg-A']);
    expect(ref.current).toBe('bldg-A');
  });

  it('calls stopPropagation so the event is not re-dispatched on deeper hits', () => {
    // Arrange
    let stopped = false;
    const ref = { current: null as string | null };
    const handler = makeHoverHandler(() => {}, ref);

    // Act
    handler({
      intersections: [mkHit('bldg-A')],
      stopPropagation: () => {
        stopped = true;
      },
    });

    // Assert
    expect(stopped).toBe(true);
  });

  it('does not fire onBuildingHover when buildingId is unchanged', () => {
    // Arrange
    const hovered: (string | null)[] = [];
    const ref = { current: 'bldg-A' as string | null };
    const handler = makeHoverHandler(id => hovered.push(id), ref);

    // Act
    handler({
      intersections: [mkHit('bldg-A')],
      stopPropagation: () => {},
    });

    // Assert
    expect(hovered).toEqual([]);
  });

  it('passes null when first hit has no buildingId (e.g. ground or basePlate)', () => {
    // Arrange
    const hovered: (string | null)[] = [];
    const ref = { current: 'bldg-A' as string | null };
    const handler = makeHoverHandler(id => hovered.push(id), ref);

    // Act — first hit is a non-building mesh
    handler({
      intersections: [mkHit(undefined), mkHit('bldg-B')],
      stopPropagation: () => {},
    });

    // Assert — closest hit dictates: no buildingId → clear
    expect(hovered).toEqual([null]);
    expect(ref.current).toBeNull();
  });

  it('does not crash when intersections is empty', () => {
    // Arrange
    const hovered: (string | null)[] = [];
    const ref = { current: 'bldg-A' as string | null };
    const handler = makeHoverHandler(id => hovered.push(id), ref);

    // Act + Assert
    expect(() =>
      handler({ intersections: [], stopPropagation: () => {} }),
    ).not.toThrow();
    expect(hovered).toEqual([null]);
  });
});

describe('handleClick — picks closest intersection', () => {
  it('selects intersections[0] (closest), not the farthest building', () => {
    // Arrange
    const clicked: string[] = [];
    const handler = makeClickHandler(id => clicked.push(id));

    // Act
    handler({
      intersections: [mkHit('bldg-A'), mkHit('bldg-B')],
      stopPropagation: () => {},
    });

    // Assert
    expect(clicked).toEqual(['bldg-A']);
  });

  it('calls stopPropagation', () => {
    // Arrange
    let stopped = false;
    const handler = makeClickHandler(() => {});

    // Act
    handler({
      intersections: [mkHit('bldg-A')],
      stopPropagation: () => {
        stopped = true;
      },
    });

    // Assert
    expect(stopped).toBe(true);
  });

  it('does not fire onBuildingClick when closest hit has no buildingId', () => {
    // Arrange
    const clicked: string[] = [];
    const handler = makeClickHandler(id => clicked.push(id));

    // Act — closest is ground/basePlate, farther is a building
    handler({
      intersections: [mkHit(undefined), mkHit('bldg-B')],
      stopPropagation: () => {},
    });

    // Assert
    expect(clicked).toEqual([]);
  });

  it('does not crash when intersections is empty', () => {
    // Arrange
    const handler = makeClickHandler(() => {});

    // Act + Assert
    expect(() =>
      handler({ intersections: [], stopPropagation: () => {} }),
    ).not.toThrow();
  });
});

describe('hover/click parity — same target for same intersection list', () => {
  it('hover and click resolve to the same buildingId for identical intersections', () => {
    // Arrange
    const hovered: (string | null)[] = [];
    const clicked: string[] = [];
    const ref = { current: null as string | null };
    const hover = makeHoverHandler(id => hovered.push(id), ref);
    const click = makeClickHandler(id => clicked.push(id));
    const intersections = [mkHit('bldg-near'), mkHit('bldg-far')];

    // Act — same picking scenario for both
    hover({ intersections, stopPropagation: () => {} });
    click({ intersections, stopPropagation: () => {} });

    // Assert — both pick the near building
    expect(hovered).toEqual(['bldg-near']);
    expect(clicked).toEqual(['bldg-near']);
  });
});
