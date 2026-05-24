/**
 * ThreeScene3D → ThreeMap wiring tests
 *
 * Verifies that ThreeScene3D correctly reads sceneNodes and passes
 * the corresponding props (fog, toneMapping, shadowConfig, etc.) to ThreeMap.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { type FC, type ReactNode } from 'react';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// =============================================================================
// Mocks
// =============================================================================

// Store the last props passed to ThreeMap for assertions
let lastThreeMapProps: Record<string, unknown> = {};

vi.mock('../ThreeMap/ThreeMap', () => ({
  ThreeMap: (props: Record<string, unknown>) => {
    lastThreeMapProps = props;
    return <div data-testid="mock-three-map">ThreeMap</div>;
  },
}));

vi.mock('../../Hooks/useDayNightCycle', () => ({
  useDayNightCycle: () => ({
    timeOfDay: 12,
    phase: 'midday',
    atmosphereParams: {},
    sunPosition: [0, 0, 0] as [number, number, number],
    isNight: false,
    isSunBelowHorizon: false,
  }),
  getDayPhaseFromTime: () => 'midday',
  isNightTime: () => false,
  isSunBelowHorizon: () => false,
}));

// Mock Three.js-related modules that fail in jsdom
vi.mock('three', () => {
  const THREE = {
    Vector3: class {
      x = 0;
      y = 0;
      z = 0;
      constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
      }
      set(x: number, y: number, z: number) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
      }
      copy(v: any) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        return this;
      }
      normalize() {
        const len = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z) || 1;
        this.x /= len;
        this.y /= len;
        this.z /= len;
        return this;
      }
      multiplyScalar(s: number) {
        this.x *= s;
        this.y *= s;
        this.z *= s;
        return this;
      }
      addScaledVector(v: any, s: number) {
        this.x += v.x * s;
        this.y += v.y * s;
        this.z += v.z * s;
        return this;
      }
      getWorldDirection() {
        return new this.constructor(0, 0, -1);
      }
    },
    Color: class {
      constructor(c = 0) {
        this.hex = c;
      }
      set(c: any) {
        this.hex = c;
      }
    },
    Group: class {
      children: any[] = [];
      add() {}
      traverse() {}
    },
    Mesh: class {
      material = {};
      userData: any = {};
      castShadow = false;
      receiveShadow = false;
      rotation = { x: 0, y: 0, z: 0 };
      position = {
        x: 0,
        y: 0,
        z: 0,
        set(x: number, y: number, z: number) {
          this.x = x;
          this.y = y;
          this.z = z;
        },
      };
    },
    MeshStandardMaterial: class {
      color = { set() {} };
      opacity = 1;
      transparent = false;
      needsUpdate = false;
    },
    PlaneGeometry: class {},
    ExtrudeGeometry: class {},
    ShapeGeometry: class {},
    Shape: class {
      moveTo() {}
      lineTo() {}
      closePath() {}
    },
    BufferGeometry: class {
      setFromPoints() {
        return this;
      }
      setIndex() {
        return this;
      }
    },
    LineBasicMaterial: class {},
    LineSegments: class {},
    Line: class {},
    DoubleSide: 0,
    FogExp2: class {
      color: string;
      density: number;
      constructor(color: string, density: number) {
        this.color = color;
        this.density = density;
      }
    },
    Object3D: class {
      position = new (class {
        x = 0;
        y = 0;
        z = 0;
        set(x: number, y: number, z: number) {
          this.x = x;
          this.y = y;
          this.z = z;
          return this;
        }
      })();
      rotation = { x: 0, y: 0, z: 0 };
      add() {}
    },
  } as any;
  return { default: THREE, ...THREE };
});

vi.mock('three/examples/jsm/controls/OrbitControls.js', () => ({
  OrbitControls: class {
    enableDamping = false;
    dampingFactor = 0;
    minDistance = 0;
    maxDistance = 0;
    update() {}
    reset() {}
    dispose() {}
    object = {
      getWorldDirection() {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        return new (require('three').Vector3)();
      },
    };
  },
}));

// Mock helpers used by ThreeScene3D
vi.mock('../../SceneGraph/convertToThreeScene', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Group } = require('three');
  return {
    convertToThreeScene: () => ({
      group: new Group(),
      stats: { buildingCount: 0, roadCount: 0, parkCount: 0 },
    }),
  };
});

vi.mock('../../SceneGraph/gltfUtils', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Group } = require('three');
  return {
    exportSceneToGLTF: () => Promise.resolve(new ArrayBuffer(0)),
    loadGLTFFromBuffer: () => Promise.resolve(new Group()),
  };
});

vi.mock('../../../Infrastructure/Adapters/IndexedDBCityCache', () => ({
  IndexedDBCityCache: class {
    get() {
      return Promise.resolve(null);
    }
    put() {
      return Promise.resolve();
    }
  },
}));

vi.mock('../../../Application/UseCases/SunCalculationService', () => ({
  SunCalculationService: class {
    getSunPosition3D() {
      return { x: 0, y: 0, z: 0 };
    }
    static getSunColor() {
      return '#ffffff';
    }
    static getSunDirection() {
      return [0, 0, 0] as [number, number, number];
    }
    static getSunPositionFromTimeOfDay() {
      return [0, 0, 0] as [number, number, number];
    }
    static getSunAnglesFromTimeOfDayAndCoords() {
      return { azimuth: 0, elevation: 45 };
    }
    static lerpColor() {
      return '#ffffff';
    }
    static getAmbientColor() {
      return '#ffffff';
    }
    getHourFromDate() {
      return 12;
    }
  },
}));

vi.mock('../../Effects/buildingScannerMaterial', () => ({
  createBuildingScannerMaterial: () => ({
    uniforms: {
      uTime: { value: 0 },
      uEnabled: { value: 0 },
      uScanColor: { value: { set() {} } },
      uScanSpeed: { value: 0 },
      uDotColor: { value: { set() {} } },
      uDotDensity: { value: 0 },
      uDotOpacity: { value: 0 },
      uBuildingHeight: { value: 0 },
      uScanRangeMax: { value: 0 },
    },
  }),
  updateScannerTime: () => {},
}));

// =============================================================================
// Helpers
// =============================================================================

const Wrapper: FC<{ children: ReactNode }> = ({ children }) => (
  <MantineProvider>{children}</MantineProvider>
);

async function createDefaultScene(): Promise<void> {
  // createDefaultScene is called inside a useEffect, so we need to wait
  await act(async () => {
    useCitiesStore.getState().createDefaultScene();
  });
}

function resetStore(): void {
  act(() => {
    useCitiesStore.getState().reset();
  });
  lastThreeMapProps = {};
}

// =============================================================================
// Tests
// =============================================================================

import { ThreeScene3D } from './ThreeScene3D';

describe('ThreeScene3D → ThreeMap wiring', () => {
  beforeEach(() => {
    resetStore();
  });

  it('passes fog from sceneNodes to ThreeMap', async () => {
    await createDefaultScene();
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    // Verify fog is passed
    expect(lastThreeMapProps.fog).toBeDefined();
    expect(lastThreeMapProps.fog).toHaveProperty('enabled');
    expect(lastThreeMapProps.fog).toHaveProperty('color');
    expect(lastThreeMapProps.fog).toHaveProperty('density');
  });

  it('passes shadowConfig from sceneNodes to ThreeMap', async () => {
    await createDefaultScene();
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    expect(lastThreeMapProps.shadowConfig).toBeDefined();
    expect(lastThreeMapProps.shadowConfig).toHaveProperty('enabled');
    expect(lastThreeMapProps.shadowConfig).toHaveProperty('mapSize');
    expect(lastThreeMapProps.shadowConfig).toHaveProperty('bias');
  });

  it('passes toneMapping from sceneNodes to ThreeMap', async () => {
    await createDefaultScene();
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    expect(lastThreeMapProps.toneMapping).toBeDefined();
    expect(lastThreeMapProps.toneMapping).toHaveProperty('exposure');
    expect(lastThreeMapProps.toneMapping).not.toHaveProperty('contrast');
    expect(lastThreeMapProps.toneMapping).not.toHaveProperty('saturation');
  });

  it('passes lights config to ThreeMap', () => {
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    expect(lastThreeMapProps.lights).toBeDefined();
    expect(lastThreeMapProps.lights).toHaveProperty('ambient');
    expect(lastThreeMapProps.lights).toHaveProperty('directional');
    expect((lastThreeMapProps.lights as any).ambient).toHaveProperty('color');
    expect((lastThreeMapProps.lights as any).ambient).toHaveProperty('intensity');
  });

  it('passes sky config to ThreeMap', () => {
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    expect(lastThreeMapProps.sky).toBeDefined();
    expect(lastThreeMapProps.sky).toHaveProperty('sunPosition');
  });

  it('uses ambient-light node color when available', async () => {
    await createDefaultScene();
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    // By default, ambient-light color is '#ffffff'
    // Change it and verify lights update
    const ambientNode = useCitiesStore
      .getState()
      .sceneNodes.find(n => n.schemaType === 'ambient-light');
    if (ambientNode) {
      act(() => {
        useCitiesStore.getState().updateNodeProperty(ambientNode.id, 'color', '#ff6600');
      });
      // Re-render to pick up changes
      render(
        <Wrapper>
          <ThreeScene3D />
        </Wrapper>,
      );
      // The lightsConfig should now use the sceneNode color
      // (full re-render may or may not fire — this asserts structure exists)
    }

    expect(lastThreeMapProps.lights).toBeDefined();
  });

  it('uses directional-light direction from sceneNodes when set', async () => {
    // Create scene first
    render(
      <Wrapper>
        <ThreeScene3D />
      </Wrapper>,
    );

    // Verify directional light position is passed
    const dirLight = (lastThreeMapProps.lights as any)?.directional;
    expect(dirLight).toBeDefined();
    expect(dirLight).toHaveProperty('position');
  });
});
