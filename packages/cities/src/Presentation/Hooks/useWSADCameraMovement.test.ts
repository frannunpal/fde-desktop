import { describe, it, expect } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { computeGroundBasis } from './useWSADCameraMovement';

// Note: the hook itself (useWSADCameraMovement) requires React/R3F context
// (useFrame + useThree). Like useDayNightCycle.test.ts, we test the pure
// helper here; behavior inside Canvas is covered by integration/visual tests.

describe('computeGroundBasis', () => {
  it('returns forward (0,0,-1) and right (1,0,0) when camera looks down -Z', () => {
    // Arrange
    const camera = new PerspectiveCamera();
    camera.position.set(0, 10, 10);
    camera.lookAt(0, 10, 0); // looking toward -Z, level

    // Act
    const basis = computeGroundBasis(camera);

    // Assert
    expect(basis).not.toBeNull();
    expect(basis!.forward.x).toBeCloseTo(0, 5);
    expect(basis!.forward.y).toBe(0);
    expect(basis!.forward.z).toBeCloseTo(-1, 5);
    expect(basis!.right.x).toBeCloseTo(1, 5);
    expect(basis!.right.y).toBeCloseTo(0, 5);
    expect(basis!.right.z).toBeCloseTo(0, 5);
  });

  it('returns null when camera looks straight down (degenerate forward)', () => {
    // Arrange
    const camera = new PerspectiveCamera();
    camera.position.set(0, 100, 0);
    camera.lookAt(0, 0, 0);

    // Act
    const basis = computeGroundBasis(camera);

    // Assert
    expect(basis).toBeNull();
  });

  it('projects an oblique camera direction onto the XZ plane', () => {
    // Arrange: camera looks 45° down toward +X
    const camera = new PerspectiveCamera();
    camera.position.set(0, 10, 0);
    camera.lookAt(10, 0, 0);

    // Act
    const basis = computeGroundBasis(camera);

    // Assert: ground-projected forward should be +X, right = forward × up = +Z
    expect(basis).not.toBeNull();
    expect(basis!.forward.y).toBe(0);
    expect(basis!.forward.length()).toBeCloseTo(1, 5);
    expect(basis!.forward.x).toBeCloseTo(1, 5);
    expect(basis!.right.length()).toBeCloseTo(1, 5);
    expect(basis!.right.z).toBeCloseTo(1, 5);
  });

  it('produces orthogonal forward and right vectors', () => {
    // Arrange
    const camera = new PerspectiveCamera();
    camera.position.set(5, 8, 7);
    camera.lookAt(0, 0, 0);

    // Act
    const basis = computeGroundBasis(camera);

    // Assert
    expect(basis).not.toBeNull();
    expect(basis!.forward.dot(basis!.right)).toBeCloseTo(0, 5);
    expect(basis!.forward.dot(new Vector3(0, 1, 0))).toBeCloseTo(0, 5);
    expect(basis!.right.dot(new Vector3(0, 1, 0))).toBeCloseTo(0, 5);
  });
});
