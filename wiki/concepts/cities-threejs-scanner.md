---
title: Cities — Scanner Cyberpunk Effect (Three.js)
created: 2026-07-25
updated: 2026-07-25
type: concept
tags: [cities, scanner, effect, shader, glsl, threejs, r3f, shader-material]
sources:
  [
    packages/cities/src/Presentation/Effects/buildingScannerMaterial.ts,
    packages/cities/src/Presentation/Effects/mergedBuildingMaterial.ts,
    packages/cities/src/Presentation/Components/ThreeMap/ThreeRenderer.tsx,
  ]
---

# Cities — Scanner Cyberpunk Effect (Three.js)

Procedural dot-grid texture on building surfaces + horizontal scanner sweep plane. Implementado como **ShaderMaterial** en Three.js (no LayerExtension como en deck.gl).

> El sistema anterior (deck.gl LayerExtension) está archivado en [[cities-scanner-effect]]. Esta página documenta la implementación Three.js actual.

---

## Architecture Overview

```
buildingScannerMaterial.ts    mergedBuildingMaterial.ts
        │                              │
        ├── ShaderMaterial             ├── ShaderMaterial (integrado)
        │   ├── uTime                  │   ├── uEnabled (1=scanner ON)
        │   ├── uEnabled               │   ├── uScanColor, uScanSpeed
        │   ├── uDotColor              │   ├── uDotColor, uDotDensity
        │   ├── uScanColor             │   ├── uDotOpacity
        │   ├── uScanSpeed             │   ├── uBuildingHeight
        │   ├── uDotDensity            │   ├── uScanRangeMax
        │   ├── uDotOpacity            │   ├── uTime ← useFrame
        │   ├── uBuildingHeight        │   └── uOpacity
        │   ├── uScanRangeMax          │
        │   └── uOpacity               │
        │                              │
        ▼                              ▼
   ScannerMesh                  MergedBuildingMesh
   (per-building,               (todos los buildings,
    standalone)                  scanner en fragment shader)
```

**Dos materiales funcionando en paralelo:**
1. **`buildingScannerMaterial`** — standalone ShaderMaterial para edificios individuales (NO merged). Usado por `ScannerMesh` cuando `scannerActive=true` en MeshAdapter.
2. **`mergedBuildingMaterial`** — ShaderMaterial integrado en el merged building mesh. El scanner está embebido como parte del fragment shader, activado vía `uEnabled` uniform.

---

## Uniforms

### buildingScannerMaterial

| Uniform | Tipo | Default | Descripción |
|---------|------|---------|-------------|
| `uTime` | float | 0 | Animation time (seconds), driven by `useFrame` |
| `uEnabled` | float | 1 | Toggle scanner on/off |
| `uDotColor` | vec3 | `#436e84` | Color of individual dots |
| `uScanColor` | vec3 | `#00ccff` | Color of the scanner sweep |
| `uScanSpeed` | float | 0.7 | Sweep speed multiplier |
| `uDotDensity` | float | 0.25 | Dots per world unit (slider value ÷ 48) |
| `uDotOpacity` | float | 0.4 | Opacity of dot layer |
| `uBuildingHeight` | float | 20 | Per-building height (sweep range) |
| `uScanRangeMax` | float | building × 1.1 | Maximum sweep height (cityMaxHeight when set) |
| `uOpacity` | float | 0.85-1.0 | Selection-aware opacity |

### mergedBuildingMaterial (scanner uniforms subset)

| Uniform | Propósito |
|---------|----------|
| `uEnabled` | Scanner ON/OFF en el shader principal |
| `uScanColor` | Color del sweep |
| `uScanSpeed` | Velocidad del sweep |
| `uDotColor` | Color de dots |
| `uDotDensity` | Densidad de dots |
| `uDotOpacity` | Opacidad de dots |
| `uBuildingHeight` | Altura por building |
| `uScanRangeMax` | Rango máximo del sweep (cityMaxHeight) |
| `uTime` | Animation time (useFrame) |

---

## ScannerMesh (ThreeRenderer.tsx)

Componente R3F que renderiza un edificio individual con scanner ShaderMaterial:

```tsx
const ScannerMesh: React.FC<{
  mesh: THREE.Mesh;       // Mesh original (position, rotation, scale, userData)
  geometry: BufferGeometry;
  scannerParams: ScannerParams;
  buildingHeight: number;
  opacity?: number;
  onClick, onPointerMove, onPointerOut,
}> = ({ mesh, geometry, scannerParams, buildingHeight, ... }) => {
  const scannerMatRef = useRef<ShaderMaterial>(null!);

  // Crear ShaderMaterial UNA vez
  if (!scannerMatRef.current) {
    scannerMatRef.current = createBuildingScannerMaterial();
    // Setear uniforms iniciales desde scannerParams
  }

  // uTime via useFrame
  useFrame((_, delta) => {
    scannerMat.uniforms.uTime.value += delta;
    invalidate();
  });

  // uOpacity reactivo
  useEffect(() => {
    scannerMat.uniforms.uOpacity.value = opacity;
  }, [opacity]);

  return (
    <mesh
      geometry={geometry}
      position={mesh.position.toArray()}
      rotation={[mesh.rotation.x, mesh.rotation.y, mesh.rotation.z]}
      userData={mesh.userData}
    >
      <primitive object={scannerMat} attach="material" />
    </mesh>
  );
};
```

---

## MergedBuildingMesh — Scanner Integrado

En `MergedBuildingMesh`, el scanner vive dentro del mismo ShaderMaterial que ventanas, iluminación y fog:

```tsx
// Imperative uniform sync from store
useEffect(() => {
  if (scannerActive) {
    mergedMat.uniforms.uEnabled.value = 1;
    setMergedScannerParams(mergedMat, scannerParams);
  } else {
    mergedMat.uniforms.uEnabled.value = 0;
  }
}, [mergedMat, scannerActive, scannerParams]);

// Per-frame: uTime
useFrame((_, delta) => {
  if (scannerActive) {
    timeRef.current += delta;
    u.uTime.value = timeRef.current;
    invalidateFrame();
  }
});
```

**Ventaja:** No requiere swap de material. El mismo shader maneja modo normal (ventanas + iluminación) y modo scanner (dot grid + sweep adicional).

---

## Activation Flow

```
Theatre toggle / building selection
        │
        ▼
ThreeScene3D → effectiveScannerActive
        │
        ├── scannerEnabled=true → scannerActive → ScannerMesh (per-building)
        └── selectedBuildingId → effectiveScannerActive → MergedBuildingMesh (uEnabled=1)
```

Dos formas de activar el scanner:
1. **Theatre toggle** — `scannerEnabled` en el store → `effectiveScannerActive = scannerEnabled || !!selectedBuildingId`
2. **Building selection** — cuando un edificio está seleccionado, TODOS los edificios muestran scanner effect

---

## Scanner Activation Flow

```
Theatre toggle / building selection
        │
        ▼
ThreeScene3D → effectiveScannerActive
        │
        └── scannerActive → ScannerMesh (per-building)
        └── uEnabled=1 → MergedBuildingMesh (integrated shader)
```

---

## Parameters (Store)

| Parameter | Type | Default | Range | Store field |
|-----------|------|---------|-------|-------------|
| `scannerEnabled` | boolean | false | - | `scannerEnabled` |
| `scanColor` | string | `#00ccff` | hex | `scanColor` |
| `scanSpeed` | number | 0.7 | 0-3 | `scanSpeed` |
| `dotColor` | string | `#436e84` | hex | `dotColor` |
| `dotDensity` | number | 12 | 2-24 | `dotDensity` (÷ 48 para uniform) |
| `dotOpacity` | number | 0.4 | 0-1 | `dotOpacity` |

---

## ScannerParams (interface)

```ts
export interface ScannerParams {
  scanColor: string;
  scanSpeed: number;
  dotColor: string;
  dotDensity: number;   // dots per world unit (dotDensity/48)
  dotOpacity: number;
  cityMaxHeight?: number; // tallest building × 1.05 → sweep range compartido
}
```

---

## Differences from deck.gl Scanner

| Aspecto | deck.gl (archive) | Three.js (actual) |
|---------|------------------|-------------------|
| Implementación | LayerExtension GLSL injection | ShaderMaterial standalone + integrated |
| Time driver | `useScannerTime` RAF + `scanMapRef.triggerRepaint()` | `useFrame` en R3F |
| Shadow conflict | REQUIERE `shadowEnabled: false` | Sin conflicto (customDepthMaterial) |
| Geometry | Per-vertex via GeoJsonLayer attributes | Per-fragment via ShaderMaterial uniforms |
| Selection integration | Layer-level props swap | Uniform-level (uOpacity, uEnabled) |
| Building height | Per-layer `scanRangeMax` uniform | Per-building `uBuildingHeight` + city-wide `cityMaxHeight` |

---

## Related

- [[cities-threejs-architecture]] — Arquitectura general Three.js
- [[cities-threejs-rendering]] — Sistema de geometría y shaders
- [[cities-scanner-effect]] — [ARCHIVED] Scanner deck.gl original
