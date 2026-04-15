/**
 * InstancedBuildings Tests
 *
 * Verifies:
 *  - InstancedMesh is created with castShadow and receiveShadow set (Bug A)
 *  - onInstanceHover is called with building id on raycaster hit (Bug B)
 *  - onInstanceHover is called with null when no hit (Bug B)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { InstancedBuildings } from './InstancedBuildings';
import { Vector3 } from 'three';
import type { Building } from '../../../Domain/Entities';

// ---------------------------------------------------------------------------
// Mocks for @react-three/fiber
// ---------------------------------------------------------------------------

// Captured useFrame callback — tests invoke it manually
let capturedFrameCallback: (() => void) | null = null;

const mockScene = {
  add: vi.fn(),
  remove: vi.fn(),
};

const mockGl = {
  domElement: document.createElement('canvas'),
};

const mockCamera = {};

const mockRaycaster = {
  setFromCamera: vi.fn(),
  intersectObject: vi.fn(() => []),
};

vi.mock('@react-three/fiber', () => ({
  useThree: () => ({
    scene: mockScene,
    gl: mockGl,
    camera: mockCamera,
    raycaster: mockRaycaster,
  }),
  useFrame: (cb: () => void) => {
    capturedFrameCallback = cb;
  },
}));

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------

const makeBuilding = (id: string): Building => ({
  id,
  footprint: [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ],
  height: 5,
  roofType: 'flat',
  attributes: {
    residents: 10,
    manager: 'Test',
    ipAddress: '10.0.0.1',
    securityLevel: 'low',
    buildingCode: 'TST-001',
    neighborhoodId: 'n1',
  },
});

const centerOffset = new Vector3(0, 0, 0);

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('InstancedBuildings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedFrameCallback = null;
    mockRaycaster.intersectObject.mockReturnValue([]);
  });

  describe('Bug A — shadows', () => {
    it('should add a mesh with castShadow=true to the scene', () => {
      const buildings = [makeBuilding('b1')];
      render(
        <InstancedBuildings
          buildings={buildings}
          colorHex="#aaaaaa"
          centerOffset={centerOffset}
        />,
      );

      expect(mockScene.add).toHaveBeenCalledTimes(1);
      const mesh = mockScene.add.mock.calls[0][0];
      expect(mesh.castShadow).toBe(true);
    });

    it('should add a mesh with receiveShadow=true to the scene', () => {
      const buildings = [makeBuilding('b1')];
      render(
        <InstancedBuildings
          buildings={buildings}
          colorHex="#aaaaaa"
          centerOffset={centerOffset}
        />,
      );

      const mesh = mockScene.add.mock.calls[0][0];
      expect(mesh.receiveShadow).toBe(true);
    });

    it('should not add a mesh to the scene when buildings array is empty', () => {
      render(
        <InstancedBuildings
          buildings={[]}
          colorHex="#aaaaaa"
          centerOffset={centerOffset}
        />,
      );

      expect(mockScene.add).not.toHaveBeenCalled();
    });
  });

  describe('Bug B — hover raycasting', () => {
    it('should call onInstanceHover with building id when raycaster hits instanceId 0', () => {
      const buildings = [makeBuilding('building-a'), makeBuilding('building-b')];
      const onInstanceHover = vi.fn();

      render(
        <InstancedBuildings
          buildings={buildings}
          colorHex="#aaaaaa"
          centerOffset={centerOffset}
          onInstanceHover={onInstanceHover}
        />,
      );

      // Simulate a raycaster hit on instance 0
      mockRaycaster.intersectObject.mockReturnValue([{ instanceId: 0 }]);

      // Invoke useFrame callback 3 times so throttle passes (every 3rd frame)
      expect(capturedFrameCallback).not.toBeNull();
      capturedFrameCallback!();
      capturedFrameCallback!();
      capturedFrameCallback!();

      expect(onInstanceHover).toHaveBeenCalledWith('building-a');
    });

    it('should call onInstanceHover with null when raycaster returns no hits', () => {
      const buildings = [makeBuilding('building-a')];
      const onInstanceHover = vi.fn();

      render(
        <InstancedBuildings
          buildings={buildings}
          colorHex="#aaaaaa"
          centerOffset={centerOffset}
          onInstanceHover={onInstanceHover}
        />,
      );

      // First set a hover so currentHoverIdRef is non-null
      mockRaycaster.intersectObject.mockReturnValueOnce([{ instanceId: 0 }]);
      capturedFrameCallback!();
      capturedFrameCallback!();
      capturedFrameCallback!();
      expect(onInstanceHover).toHaveBeenCalledWith('building-a');

      // Now clear hits — next throttled frame should emit null
      mockRaycaster.intersectObject.mockReturnValue([]);
      capturedFrameCallback!();
      capturedFrameCallback!();
      capturedFrameCallback!();

      expect(onInstanceHover).toHaveBeenCalledWith(null);
    });

    it('should not call onInstanceHover when no prop provided', () => {
      const buildings = [makeBuilding('b1')];
      mockRaycaster.intersectObject.mockReturnValue([{ instanceId: 0 }]);

      expect(() => {
        render(
          <InstancedBuildings
            buildings={buildings}
            colorHex="#aaaaaa"
            centerOffset={centerOffset}
          />,
        );
        capturedFrameCallback?.();
        capturedFrameCallback?.();
        capturedFrameCallback?.();
      }).not.toThrow();
    });
  });
});
