---
title: Cities — Three.js Rendering System
created: 2026-07-25
updated: 2026-07-25
type: concept
tags: [cities, threejs, r3f, rendering, geometry, shaders, coordinates]
sources:
  [
    packages/cities/src/Presentation/SceneGraph/convertToThreeScene.ts,
    packages/cities/src/Presentation/SceneGraph/buildMergedBuildingGeometry.ts,
    packages/cities/src/Presentation/Effects/mergedBuildingMaterial.ts,
    packages/cities/src/Presentation/Effects/buildingScannerMaterial.ts,
    packages/cities/src/Presentation/Effects/roadMarkingsMaterial.ts,
    packages/cities/src/Presentation/Components/ThreeMap/ThreeRenderer.tsx,
  ]
---

# Cities — Three.js Rendering System

Sistema de renderizado 3D con @react-three/fiber (R3F): geometría merged, shaders custom, post-processing.

> El sistema anterior (deck.gl GeoJsonLayer + LayerExtension) está archivado. Ver [[cities-threejs-architecture]] para la arquitectura general.

---

## Coordinate System

Two coordinate conventions coexist in the pipeline:

### MapGenerator → Three.js Conversion

```
MapGenerator: XY = footprint plane, Z implicit
Three.js: XZ = ground plane, Y = up
```

**Conversion in `convertToThreeScene.ts`:**
```ts
group.rotation.x = -Math.PI / 2; // XY plane → XZ ground plane
// After rotation: X → X, Y → -Z, Z → Y
```

### ExtrudeGeometry Convention (CRÍTICO)

`ExtrudeGeometry` crea geometría con:
- **XY** = footprint (plano del mapa)
- **Z** = height (dirección de extrusión)

Esto difiere de `BoxGeometry/CylinderGeometry/SphereGeometry` que usan **Y = height** por defecto. Implicaciones:

| Aspecto | ExtrudeGeometry | Primitives (Box/Cylinder/Sphere) |
|---------|----------------|----------------------------------|
| Height axis | Z | Y (require `rotateX(PI/2)`) |
| Horizontal faces | `absN.z > 0.9` | `absN.y > 0.9` |
| Window UV (X-facing) | `vec2(pos.y, pos.z)` | `vec2(pos.x, pos.y)` |
| Window UV (Y-facing) | `vec2(pos.x, pos.z)` | `vec2(pos.y, pos.x)` |

### toNonIndexed() REQUISITO

```ts
// ExtrudeGeometry → indexed
// Box/Cylinder/Sphere → non-indexed
// mergeGeometries requires ALL input geometries to have the SAME index type
if (geo.index) {
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();
  geo = nonIndexed;
}
```

---

## Geometry Pipeline

### convertToThreeScene()

Convierte `Building[]` + `GeneratedMapData` → `THREE.Group` listo para render:

```
convertToThreeScene(buildings, mapData)
│
├── buildMergedBuildingGeometry(buildings)
│     └── 1 solo BufferGeometry con todos los edificios
│           ├── position: Float32BufferAttribute (vértices merged)
│           ├── color: vertex colors (height-based)
│           ├── buildingId: índice numérico para selection/hover
│           └── buildingHeight: altura para scanner range
│
├── roadsToMesh(roads, color, lineWidth)
│     └── Mesh con MeshBasicMaterial + UVs para RoadMarkingsMaterial
│
├── polygonToShapeMesh(parks/river/sea/coast)
│     └── Mesh con MeshStandardMaterial + opacity
│
└── group.rotation.x = -PI/2 → todo al XZ ground plane
```

### NaN Guards (3 niveles)

Coordenadas NaN en footprints (jsts buffer, PolyK slice, streamlines) causan crashes silenciosos. Guards aplicados:

| Nivel | Ubicación | Acción |
|-------|----------|--------|
| 1 | `buildMergedBuildingGeometry` — loop principal | `isFinite(v.x) && isFinite(v.y)` → skip building entero |
| 2 | `createExtrudeGeometry` | `isFinite` → retorna `BufferGeometry()` vacío |
| 3 | `roadsToMesh` + `polygonToShapeMesh` | `isFinite` → skip segment/polygon |

---

## Merged Building Geometry

### ¿Por qué merge?

Antes: 2000+ draw calls (1 por edificio). Ahora: **1 draw call** para TODOS los edificios.

### Pipeline

```ts
buildMergedBuildingGeometry(buildings: Building[]): MergedBuildingResult {
  const geometries: BufferGeometry[] = [];
  const idMap: string[] = [];

  for (const building of buildings) {
    // NaN guard + degenerate guard
    if (hasNaN || footprint.length < 3) continue;

    // Detailed mode: parts[] → main/setback/dome/cylinder
    if (building.parts?.length > 0) {
      for (const part of building.parts) {
        const geo = createPartGeometry(part, footprint);
        if (geo) partGeos.push(geo);
      }
    } else {
      // Legacy mode: single ExtrudeGeometry
      const geo = createExtrudeGeometry(footprint, height, height/2);
      partGeos.push(geo);
    }

    // Apply vertex attributes (color, buildingId, buildingHeight)
    // toNonIndexed() before push
    geometries.push(...partGeos);
    idMap.push(building.id);
  }

  return {
    geometry: mergeGeometries(geometries, false),
    idMap,
    buildingCount: geometries.length,
  };
}
```

---

## Shader Materials

### mergedBuildingMaterial.ts

ShaderMaterial custom para el merged building mesh. Reemplaza MeshStandardMaterial con un shader GLSL completo:

**Features:**
- **Ventanas procedurales** — grid basado en floorHeight + building hash determinista
- **Iluminación** — uSunDir, uSunColor, uAmbientStrength (desde store, imperativo)
- **Scanner** — dot grid + sweep integrado (uEnabled uniform)
- **Selection dimming** — uUnselectedOpacity para edificios no seleccionados
- **Fog** — fogColor, fogNear, fogFar (THREE.Fog params)
- **Reflection** — uWindowReflectionIntensity, uCameraPosition para envMap simulado
- **Tint** — uTintColor, uShininess, wireframe (desde store)

**Uniform update pattern (Paso 5):**

Las uniforms animadas (sun, ambient, tint, windows, fog) se actualizan **imperativamente** vía `useCitiesStore.subscribe()` en un solo callback, no con selectores individuales. Esto evita ~12 selectores + 4 useEffects que re-renderizarían MergedBuildingMesh ~60×/s durante el ciclo día/noche.

```ts
useEffect(() => {
  const apply = () => {
    const s = useCitiesStore.getState();
    u.uSunDir.value.set(sx, sy, sz);
    u.uSunColor.value.set(s.sunColor);
    u.uAmbientStrength.value = s.ambientIntensity;
    u.uTintColor.value.set(s.buildingTint);
    u.uWindowEmissiveIntensity.value = s.windowEmissiveIntensity;
    // ... fog, reflection, grid scale, floor height
  };
  apply();
  return useCitiesStore.subscribe(apply);
}, [mergedMat]);
```

### buildingScannerMaterial.ts

ShaderMaterial standalone para el scanner (sin ventanas ni iluminación). Usado por `ScannerMesh` cuando `scannerActive=true` y el edificio NO está en el merged mesh.

### roadMarkingsMaterial.ts

ShaderMaterial para carreteras con marcas viales procedurales (líneas discontinuas). Reemplaza `MeshBasicMaterial` de `roadsToMesh`.

---

## Context Lost Handling

El Canvas R3F registra handlers en el DOM canvas para `webglcontextlost` / `webglcontextrestored`:

```tsx
function ContextLostHandler() {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); // Permite que Three.js intente restaurar
    });
    canvas.addEventListener('webglcontextrestored', () => {
      invalidate(); // Re-render tras restauración
    });
    return () => { /* cleanup */ };
  }, [gl, invalidate]);
}
```

El Canvas está **siempre montado**, por lo que el contexto WebGL se crea una vez y estos handlers lo protegen durante toda la sesión.

---

## Frameloop

`frameloop="always"` — originalmente era `"demand"` pero causaba **WebGL context loss** durante generación con Web Worker: los progress updates (30+ store changes en <1s) disparaban `StoreInvalidator.invalidate()` en ráfaga → GPU sobrecargada.

---

## Key Files

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| `convertToThreeScene.ts` | 333 | Conversión MapGenerator → THREE.Group |
| `buildMergedBuildingGeometry.ts` | 262 | Merge de geometrías de edificios |
| `mergedBuildingMaterial.ts` | ~400 | Shader: ventanas, scanner, selección, luces, fog |
| `buildingScannerMaterial.ts` | ~150 | Shader standalone del scanner |
| `roadMarkingsMaterial.ts` | ~80 | Shader marcas viales procedurales |
| `ThreeRenderer.tsx` | 1557 | Canvas R3F + todos los adapters |

---

## Related

- [[cities-threejs-architecture]] — Arquitectura general Three.js
- [[cities-threejs-scanner]] — Scanner cyberpunk effect
- [[cities-lighting-system]] — Sistema de iluminación y sombras
- [[cities-processing-queue]] — Cola de procesamiento async
