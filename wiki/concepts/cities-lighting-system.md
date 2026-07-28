---
title: Cities — Lighting & Shadow System (Three.js / R3F)
created: 2026-05-17
updated: 2026-07-25
type: concept
tags: [cities, lighting, suncalc, threejs, r3f, shadows, shaders, coordinates]
sources:
  [
    packages/cities/src/Presentation/Components/ThreeMap/ThreeRenderer.tsx,
    packages/cities/src/Presentation/Effects/mergedBuildingMaterial.ts,
    packages/cities/src/Application/UseCases/SunCalculationService.ts,
    packages/cities/src/Presentation/Hooks/useDayNightCycle.ts,
    packages/cities/src/Infrastructure/Stores/citiesStore.ts,
    packages/cities/src/Presentation/Components/CitiesTheatre/SettingsPanel.tsx,
  ]
---

# Cities — Lighting & Shadow System (Three.js / R3F)

Rendering pipeline for 3D city lighting using **Three.js R3F**, **SunCalc** astronomical calculations, and **reactive light wrappers** + **native shadow maps** via directional light.

![[cities-lighting-architecture.svg|697]]

> **Note**: The previous deck.gl system used `LightingEffect`, `ShadowMapEffect` (custom FBO + PCSS), and `SunLightingExtension`. The current Three.js R3F system uses **reactive light wrappers** (Zustand subscriptions in-place), **native Three.js shadow maps** via `ShadowDirLight`, and **mergedBuildingMaterial** shader. See [[cities-threejs-architecture]] for full migration context.

---

## Coordinate System — CRITICAL (2026-06-17, valid for BOTH backends)

Three.js R3F uses **Y-up**: `[X=right, Y=up, Z=forward]`.
`SunCalculationService.getSunDirection()` returns **Y-up** (astronomical convention): `[East=X, Up=Y, North=Z]`.

Since both Three.js and SunCalc use Y-up, **no Y↔Z swap is needed** for the Three.js consumer. The `ShadowDirLight` component computes sun position directly:

```ts
const altRad = (sunElevation * Math.PI) / 180;
const azRad = (sunAngle * Math.PI) / 180;
l.position.set(
  SUN_DIST * Math.cos(altRad) * Math.sin(azRad),  // X
  SUN_DIST * Math.sin(altRad),                     // Y = up
  SUN_DIST * Math.cos(altRad) * Math.cos(azRad),  // Z
);
```

The deck.gl consumers of `getSunDirection()` required Y↔Z swap (documented in commit `d1bdbd9`). This is irrelevant for the Three.js path.

---

## Data Flow (Three.js / R3F)

```
SettingsPanel                         SunCalc
   │                                     │
   ├── timeOfDay ────────────────────────┤
   ├── simulationDate ───────────────────┤
   └── geoCoordinates (read-only)        │
                                         │
                                getSunAnglesFromTimeOfDayAndCoords()
                                         │
                                         ▼
                                  Cities Store
                               (sunAngle, sunElevation)
                                         │
                    ┌────────────────────┼────────────────────┐
                    ▼                    ▼                    ▼
           useDayNightCycle      ShadowDirLight         MergedBuildingMaterial
           (rAF loop)            (ThreeRenderer)       (ShaderMaterial)
                    │                    │                    │
                    ▼                    ▼                    ▼
            ANIMATED_FIELDS     l.position.set(x,y,z)  u.uSunDir.value.set()
            → sunColor          l.color.set()          u.uSunColor.value.set()
            → ambientIntensity  l.intensity =          u.uAmbientStrength.value
            → directionalIntensity  shadowsEnabled
            → fog*
                    │
                    ▼
             ReactiveSky / ReactiveAmbientLight
             (subscription → uniform/light mutation in-place)
```

---

## Reactive Lights (Three.js / R3F)

Three types of lights, each using **Zustand subscription in-place** to avoid React re-renders on every frame of the day/night cycle:

### ShadowDirLight (Directional Light + Shadows)

```tsx
const ShadowDirLight: React.FC<ShadowConfig> = (props) => {
  const lightRef = useRef<THREE.DirectionalLight>(null!);

  // Animated color/intensity/position from store — imperative update
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      const l = lightRef.current;
      if (s.sunColor) l.color.set(s.sunColor);
      const isNight = (s.sunElevation ?? 35) < 0;
      l.intensity = isNight ? 0 : (s.directionalIntensity ?? 0.8);
      // Sun position from sunAngle + sunElevation
      l.position.set(
        SUN_DIST * Math.cos(altRad) * Math.sin(azRad),
        SUN_DIST * Math.sin(altRad),
        SUN_DIST * Math.cos(altRad) * Math.cos(azRad),
      );
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);

  // Shadow camera sync — update projection matrix when position changes
  useFrame(() => {
    if (positionChanged) {
      lightRef.current.target.updateMatrixWorld();
      lightRef.current.shadow.camera.updateProjectionMatrix();
    }
  });

  return (
    <directionalLight ref={lightRef}
      castShadow={shadowsEnabled}
      shadow-mapSize-width={2048}
      shadow-bias={0.005}
      shadow-radius={3}
      shadow-camera-right={1000} shadow-camera-left={-1000}
      shadow-camera-top={1000} shadow-camera-bottom={-1000}
    />
  );
};
```

### ReactiveAmbientLight

```tsx
const ReactiveAmbientLight: React.FC = () => {
  const ref = useRef<THREE.AmbientLight>(null!);
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      ref.current.color.set(s.ambientColor ?? '#99bbdd');
      ref.current.intensity = (s.ambientIntensity ?? 0.3) * (s.ambientBoostFactor ?? 1);
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);
  return <ambientLight ref={ref} />;
};
```

### ReactiveHemisphereLight

```tsx
const ReactiveHemisphereLight: React.FC = () => {
  const ref = useRef<THREE.HemisphereLight>(null!);
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      ref.current.color.set(s.hemiLightSkyColor ?? '#88ccff');
      ref.current.groundColor.set(s.hemiLightGroundColor ?? '#332211');
      ref.current.intensity = s.hemiLightIntensity ?? 0.4;
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);
  return <hemisphereLight ref={ref} />;
};
```

### ReactiveSky (Preetham via drei)

```tsx
const ReactiveSky: React.FC<SkyConfig> = (props) => {
  const groupRef = useRef<THREE.Group>(null!);
  const initialSunPosition = computeSunXYZ(initialAngle, initialElevation);

  // After mount, mutate sky shader's sunPosition uniform in-place
  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      const [x, y, z] = computeSunXYZ(s.sunAngle ?? 135, s.sunElevation ?? 35);
      const skyMesh = groupRef.current?.children[0] as THREE.Mesh;
      const mat = skyMesh?.material as THREE.ShaderMaterial;
      const u = mat?.uniforms?.sunPosition;
      if (u) u.value.set(x, y, z);
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);

  return (
    <group ref={groupRef}>
      <Sky distance={450000} sunPosition={initialSunPosition}
           turbidity={2} rayleigh={1} />
    </group>
  );
};
```

---

## Shadow System (Native Three.js)

In Three.js R3F, shadows are handled **natively** by the renderer. No custom Effect, FBO, or shader module needed.

### Pipeline

1. **`ShadowDirLight`** — directional light with `castShadow`, `shadow-mapSize`, `shadow-bias`, `shadow-radius`
2. **Canvas** — `shadows="basic"` enables shadow map
3. **Meshes** — `castShadow` on buildings, `receiveShadow` on ground/base
4. **MergedBuildingMesh** — `customDepthMaterial={depthMat}` ensures ShaderMaterial buildings participate in shadow pass

### Shadow Settings

| Parameter | Default | Store field | Location |
|-----------|---------|-------------|----------|
| `shadowsEnabled` | true | via `shadow-settings` sceneNode | ShadowDirLight |
| `mapSize` | 2048 | `shadow-settings` sceneNode | ShadowDirLight |
| `bias` | 0.005 | `shadow-settings` sceneNode | ShadowDirLight shadow-bias |
| `shadowNormalBias` | 0 | `shadowNormalBias` | ShadowDirLight |
| `shadowMapType` | PCFSoft | `shadowMapType` | RendererSettings |
| `pcfRadius` | 3 | `shadow-settings` sceneNode | ShadowDirLight shadow-radius |

**Unlike deck.gl**, there is NO PCSS blocker search / penumbra estimation. Three.js uses built-in PCF (Percentage-Closer Filtering) with `shadow-radius` controlling softness.

---

## Scanner — No Shadow Conflict

In Three.js, the scanner ShaderMaterial (`mergedBuildingMaterial`) sets `transparent: true` and provides a `customDepthMaterial` (`MeshDepthMaterial`) for the shadow pass. **No conflict between scanner and shadows** — they coexist:

```tsx
const depthMat = new THREE.MeshDepthMaterial({
  depthPacking: THREE.RGBADepthPacking,
  side: THREE.DoubleSide,
});

<mesh customDepthMaterial={depthMat}>
  <primitive object={mergedMat} attach="material" />
</mesh>
```

The `customDepthMaterial` ensures the shadow camera renders correct depth values even when the main material has transparency/custom color logic.

---

## SceneFog

```tsx
function SceneFog() {
  const sceneRef = useRef(useThree().scene);
  const fogRef = useRef(new THREE.Fog(new THREE.Color('#000'), 1, 1000));

  useEffect(() => {
    const apply = () => {
      const s = useCitiesStore.getState();
      const enabled = s.fogEnabled ?? true;
      if (enabled) {
        fogRef.current.color.set(s.fogColor ?? '#f0ece0');
        fogRef.current.near = s.fogNear ?? 50;
        fogRef.current.far = s.fogFar ?? 800;
        sceneRef.current.fog = fogRef.current;
      } else {
        sceneRef.current.fog = null;
      }
      invalidate();
    };
    apply();
    return useCitiesStore.subscribe(apply);
  }, []);

  return null;
}
```

**CRITICAL:** The `mergedBuildingMaterial` shader has `fog: false` on the ShaderMaterial because it implements fog manually in GLSL (`smoothstep(fogNear, fogFar, dist)`). This prevents Three.js from overwriting the custom fog uniform.

---

## Post-Processing (SSAO + Bloom)

```tsx
<EffectComposer enableNormalPass>
  <SSAO
    samples={ssaoSamples} rings={ssaoRings}
    radius={ssaoRadius} intensity={ssaoIntensity}
    bias={ssaoBias} luminanceInfluence={ssaoLuminanceInfluence}
  />
  <Bloom
    luminanceThreshold={bloomLuminanceThreshold}
    luminanceSmoothing={bloomLuminanceSmoothing}
    intensity={bloomIntensity} radius={bloomRadius}
  />
</EffectComposer>
```

Isolated in `<SsaoBloomPasses />` so param updates don't re-render SceneContent.

---

## Scene Graph Lights vs Flat Store (Three.js)

| System | Source | Used by | Notes |
|--------|--------|---------|-------|
| **Flat Store** | `ambientIntensity`, `directionalIntensity`, `sunColor`, etc. | ReactiveAmbientLight, ShadowDirLight | Animated by useDayNightCycle rAF loop + FIELD_TO_NODE for Theatre display |
| **SceneNodes** | `sceneNodes` values | SceneOutliner display only (Theatre) | Read-only in ThreeRenderer; the flat store fields are the source of truth for rendering |

---

## Sun Position Calculation

Uses **SunCalc** (`npm: suncalc ^1.9.0`) for real astronomical sun position.

### Function Chain

```
SunCalculationService.getSunAnglesFromTimeOfDayAndCoords(timeOfDay, coords, date?)
  │
  ├── Converts local timeOfDay → UTC using longitude offset
  ├── Creates UTC Date object for SunCalc
  │
  └── SunCalc.getPosition(date, lat, lon)
        │
        ├── altitude (radians → degrees) → **sunElevation**
        └── azimuth (radians → degrees, +180° normalization) → **sunAngle**
```

### Direction Convention (Three.js)

`getSunDirection(azimuth, elevation)` returns **FROM-scene-TO-sun** in **Y-up**: `[East, Up, North]`.  
Three.js R3F also uses **Y-up**: `[X=right, Y=up, Z=forward]`.  
No swap needed — the `ShadowDirLight` computes position directly from `sunAngle`/`sunElevation`.

---

## Wireframe System (Three.js)

Wireframe is controlled via `mergedBuildingMaterial` shader:

| Property | Type | Default | Store field |
|----------|------|---------|-------------|
| `wireframe` | boolean | `false` | `buildingWireframe` |
| `wireframeColor` | color | `#4a4a55` | `wireframeColor` |

The `mergedBuildingMaterial` sets `mergedMat.wireframe = buildingWireframe` imperatively from the store subscription.

---

## SettingsPanel

Mini-app inside the Theatre ⚙️ button. Unchanged from pre-migration:

### Sections

| Section                | Content                                                        | Interaction                    |
| ---------------------- | -------------------------------------------------------------- | ------------------------------ |
| **About**              | Project description + FDE Desktop reference                    | Read-only                      |
| **Date & Time**        | Simulation date picker + Time of day slider + Location display | Direct store binding           |
| **Save Configuration** | Download current state as `.json` file                         | Blob + anchor download         |
| **Load Configuration** | File upload via FileInput + drag & drop zone                   | FileReader → `applySnapshot()` |

### Snapshot Format

```json
{
  "version": 1,
  "exportedAt": "2026-05-17T04:00:00.000Z",
  "seed": "default-city",
  "sceneNodes": [...],
  "sunAngle": 135,
  "sunElevation": 35,
  "timeOfDay": 9.5,
  "simulationDate": null,
  ...
}
```

The `applySnapshot()` function maps known keys to store setters (35+ fields).

---

## Default Values (from Obsidian Research)

| Parameter              | Old default  | New default                            | Research basis                      |
| ---------------------- | ------------ | -------------------------------------- | ----------------------------------- |
| `timeOfDay`            | 6 (sunrise)  | **9.5** (mid-morning)                  | ~35° elevation for balanced shadows |
| `sunAngle`             | 90° (East)   | **135°** (Southeast)                   | More dramatic face shading          |
| `sunElevation`         | 0° (horizon) | **35°**                                | Visible shadow casting              |
| `ambientIntensity`     | 0.6          | **0.2** (store) / **0.5** (scene node) | 0.05-0.2 research range             |
| `directionalIntensity` | 0.8          | **1.5**                                | 0.5-2.0 research range              |
| `shadowMapSize`        | 2048         | **4096**                               | High quality shadows                |
| `vignetteIntensity`    | 0.3          | **0.2**                                | Daytime subtle vignette             |
| `toneMappingExposure`  | 1.0          | **1.2**                                | ACES middleGrey                     |
| `fogColor`             | `#ffffff`    | **`#f0ece0`**                          | Warm morning tint                   |

---

## Key Files

| File                       | Lines | Purpose                                                              |
| -------------------------- | ----- | -------------------------------------------------------------------- |
| `DeckGLMap.tsx`            | 329   | Main 3D rendering, timeOfDay sync, material config, ShadowMapEffect creation, scanner wiring |
| `SunCalculationService.ts` | 401   | SunCalc wrapper, position/direction/color helpers (Y-up convention)  |
| `sceneElementSchemas.ts`   | 1476  | Scene node schemas with Y-up→Z-up swap + dynamic lighting            |
| `shadowModule.ts`          | 336   | Custom GLSL shadow shader: PCSS, Poisson disk, out-of-frustum guard, slope-scaled bias |
| `ShadowMapEffect.ts`       | 387   | Custom Effect: FBO depth32float, light VP, per-frame uniforms        |
| `shadowLayerExtension.ts`  | 56    | LayerExtension enabling shadow participation                         |
| `buildSceneGraphPipeline.ts` | 165  | Pure pipeline: wires shadow-settings → ShadowMapEffect               |
| `SettingsPanel.tsx`        | 400+  | About, Date/Time, Save/Load JSON                                     |
| `mapboxLighting.ts`        | 88    | Mapbox native light transitions                                      |
| `citiesStore.ts`           | 946   | Zustand store with persist v5                                        |
| `sunLightingExtension.ts`  | 136   | Legacy GLSL extension (unused, preserved)                            |
| `scannerBuildingExtension.ts` | 259 | Scanner cyberpunk effect: dot grid + sweep (DISABLES shadow pipeline) |
| `CitiesTheatre.tsx`        | 136   | Root panel layout (toolbar/hierarchy/properties)                     |
| `theatreSchema.ts`         | 387   | Schema Theatre + Geometry layers                                     |

---

## Troubleshooting

### Shadows not appearing

1. **`shadowEnabled` not set on layer** — each layer needs `shadowEnabled: true` (or `ShadowLayerExtension`)
2. **Sun elevation too low** — shadows only render when `sunElevation > 5°` (below that the `ShadowMapEffect` disables itself)
3. **Scanner active** — see [[#Scanner Pipeline Conflict (CRITICAL)]]
4. **Light size too small** — `lightSize < 0.1` makes PCSS penumbra effectively zero (hard shadows that may be invisible on low-res targets)
5. **Shadow map resolution** — `mapSize: 2048` may be too low for wide city views with tall buildings

### Shadow acne / Peter Panning

### Shadows not appearing (Three.js)

1. **`castShadow` not set on meshes** — buildings need `castShadow=true`, ground/base need `receiveShadow=true`
2. **Canvas `shadows="basic"`** — must be set on the R3F Canvas
3. **Sun elevation too low** — `ShadowDirLight` sets `intensity=0` when `sunElevation < 0`
4. **ShadowMapType** — `PCFSoftShadowMap` deprecated, falls back to `PCFShadowMap` automatically

### Buildings too dark / no directional variation

1. **`ShadowDirLight.intensity`** set to 0 at night — check `sunElevation`. Daytime should be `directionalIntensity` (1.5 default)
2. **Ambient too low** — `ambientIntensity` should be ≥ 0.2 for visible fill light
3. **ShaderMaterial uniforms** — `uSunDir`, `uSunColor`, `uAmbientStrength` must be set from store subscription

### Fog

**City invisible at night**: `fogFar` too short. Minimum: `fogFar ≥ 800` for night, `≥ 500` for dusk.
**Runtime crash**: set `fog: false` on ShaderMaterial and handle fog manually in GLSL (`smoothstep(fogNear, fogFar, dist)`).

## Related

- [[cities-threejs-architecture]] — Full Three.js R3F architecture
- [[cities-threejs-rendering]] — Geometry + shader systems
- [[cities-threejs-scanner]] — Scanner ShaderMaterial
- [[cities-deckgl-theatre]] — [ARCHIVED] Previous deck.gl system
- [[coordinate-system-audit-2026-06-17]] — Full grimorio in Obsidian
