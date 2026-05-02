/**
 * CityBuildings - Extruded polygons for city buildings
 *
 * Uses ExtrudeGeometry to render buildings with their actual footprint shapes
 * (triangular, quadrilateral, polygonal) instead of approximating as boxes.
 *
 * Coordinate transformation:
 * - Canvas X -> World X
 * - Canvas Y -> World Z (with flip)
 * - Extrusion depth -> World Y (height)
 *
 * @see PLAN-3D-Refinado.md - FASE 5: Buildings & Roads
 * @see MapGenerator/src/ts/model_generator.ts - polygonToMesh approach
 */

import { useMemo } from 'react'
import * as THREE from 'three'
import { useSceneData3D } from '../../Hooks/useSceneData3D'
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator'
import { DEFAULT_Z_LEVELS } from '../../../Shared/Constants/zLevels'

// ============================================================================
// Materials
// ============================================================================

/**
 * Building material with warm tones
 */
function createBuildingMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#8b7355', // Warm beige/gray
    roughness: 0.7,
    metalness: 0.1,
    side: THREE.DoubleSide,
  })
}

// ============================================================================
// Geometry Generation
// ============================================================================

/**
 * Create extruded building geometry from footprint
 *
 * Transformation pipeline:
 * 1. Transform footprint vertices from canvas to world coordinates
 * 2. Create THREE.Shape with (worldX, -worldZ) - Shape uses X,Y but we need X,-Z mapping
 * 3. Extrude along Z (depth = height)
 * 4. Rotate X +90° to convert Z-up to Y-up
 * 5. Translate Y to zLevel for ground offset
 */
function createBuildingGeometry(
  footprint: Array<{ x: number; y: number }>,
  height: number,
  canvasToWorld: (x: number, y: number, elevation?: number) => { x: number; y: number; z: number },
  zLevel: number
): THREE.BufferGeometry | null {
  if (footprint.length < 3) return null

  // Validate height
  if (!Number.isFinite(height) || height <= 0) return null

  // Transform all footprint vertices to world coordinates
  // We only need X and Z from world (Y is height)
  const worldPoints: Array<{ x: number; z: number } | null> = footprint.map(p => {
    // Validate footprint coordinates
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null
    const world = canvasToWorld(p.x, p.y, zLevel)
    // Validate world coordinates
    if (!Number.isFinite(world.x) || !Number.isFinite(world.z)) return null
    return { x: world.x, z: world.z }
  })

  // Skip if any point is invalid
  if (worldPoints.some(p => p === null)) return null

  // Type assertion: all points are valid after the check above
  const validPoints = worldPoints as Array<{ x: number; z: number }>

  // Create shape in world space
  // Shape X = worldX
  // Shape Y = -worldZ (after X rotation +90°, Y->-Z, so -Z->Z)
  const shape = new THREE.Shape()
  shape.moveTo(validPoints[0].x, -validPoints[0].z)

  for (let i = 1; i < validPoints.length; i++) {
    shape.lineTo(validPoints[i].x, -validPoints[i].z)
  }
  shape.closePath()

  // Extrude: depth = height (building height)
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    steps: 1,
    depth: height,
    bevelEnabled: false,
  }
  const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings)

  // Rotate X -90° to make extrusion along Y (Y-up convention)
  // Before: Shape is in XY plane, extrusion along Z positive
  // After: Shape is in XZ plane, extrusion along Y positive
  // Note: We use -90° because +90° would flip Y to -Y
  geometry.rotateX(-Math.PI / 2)

  // Translate to ground level (zLevel) + move base to Y=0
  // ExtrudeGeometry creates geometry from Y=0 upward after rotation
  geometry.translate(0, zLevel, 0)

  return geometry
}

/**
 * Merge multiple geometries for performance (single draw call)
 */
function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geometries.length === 0) {
    return new THREE.BufferGeometry()
  }

  if (geometries.length === 1) {
    return geometries[0]
  }

  // Count total vertices and indices
  let totalVertices = 0
  let totalIndices = 0

  for (const geo of geometries) {
    const posAttr = geo.getAttribute('position')
    totalVertices += posAttr ? posAttr.count : 0
    totalIndices += geo.index ? geo.index.count : totalVertices
  }

  const positions = new Float32Array(totalVertices * 3)
  const normals = new Float32Array(totalVertices * 3)
  const uvs = new Float32Array(totalVertices * 2)
  const indices: number[] = []

  let vertexOffset = 0
  let indexValue = 0

  for (const geo of geometries) {
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute
    const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute
    const uvAttr = geo.getAttribute('uv') as THREE.BufferAttribute

    if (!posAttr) continue

    // Copy positions
    for (let i = 0; i < posAttr.count; i++) {
      positions[(vertexOffset + i) * 3] = posAttr.getX(i)
      positions[(vertexOffset + i) * 3 + 1] = posAttr.getY(i)
      positions[(vertexOffset + i) * 3 + 2] = posAttr.getZ(i)
    }

    // Copy normals if present
    if (normAttr) {
      for (let i = 0; i < normAttr.count; i++) {
        normals[(vertexOffset + i) * 3] = normAttr.getX(i)
        normals[(vertexOffset + i) * 3 + 1] = normAttr.getY(i)
        normals[(vertexOffset + i) * 3 + 2] = normAttr.getZ(i)
      }
    }

    // Copy UVs if present
    if (uvAttr) {
      for (let i = 0; i < uvAttr.count; i++) {
        uvs[(vertexOffset + i) * 2] = uvAttr.getX(i)
        uvs[(vertexOffset + i) * 2 + 1] = uvAttr.getY(i)
      }
    }

    // Copy or generate indices
    if (geo.index) {
      for (let i = 0; i < geo.index.count; i++) {
        indices.push(geo.index.getX(i) + vertexOffset)
      }
    } else {
      for (let i = 0; i < posAttr.count; i++) {
        indices.push(indexValue++)
      }
    }

    vertexOffset += posAttr.count
  }

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))

  if (indices.length > 0) {
    merged.setIndex(indices)
  }

  return merged
}

// ============================================================================
// Component
// ============================================================================

/**
 * City buildings rendered as extruded polygons
 *
 * Buildings are positioned at buildingsOffset z-level (0.01) to avoid z-fighting.
 */
export function CityBuildings() {
  const { buildings } = useSceneData3D()
  const { isInitialized, canvasToWorld } = useSceneCoordinator()

  // Create merged geometry from all building footprints
  const geometry = useMemo(() => {
    if (!isInitialized || buildings.length === 0) return null

    console.log('[CityBuildings] Processing', buildings.length, 'buildings')
    const zLevel = DEFAULT_Z_LEVELS.buildingsOffset
    const geometries: THREE.BufferGeometry[] = []

    let validCount = 0
    let invalidCount = 0

    for (const building of buildings) {
      const footprint = building.footprint
      const height = building.height

      if (footprint.length < 3) {
        invalidCount++
        continue
      }

      const geo = createBuildingGeometry(
        footprint,
        height,
        canvasToWorld,
        zLevel
      )

      if (geo) {
        geometries.push(geo)
        validCount++
      } else {
        invalidCount++
      }
    }

    console.log('[CityBuildings] Valid:', validCount, 'Invalid:', invalidCount)

    // Merge all geometries for performance (single draw call)
    return mergeGeometries(geometries)
  }, [isInitialized, buildings, canvasToWorld])

  // Create material
  const material = useMemo(() => createBuildingMaterial(), [])

  if (!isInitialized || buildings.length === 0 || !geometry) {
    return null
  }

  return (
    <mesh
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  )
}