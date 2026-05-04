/**
 * CityTerrain - Geometrías del terreno de la ciudad
 *
 * Renderiza el suelo (ground), mar, ríos y parques como geometrías planas
 * con diferentes z-levels para evitar z-fighting.
 *
 * @see PLAN-3D-Refinado.md - FASE 4: Scene Components (MVP)
 */

import { useMemo } from 'react';
import * as THREE from 'three';
import { useSceneData3D } from '../../Hooks/useSceneData3D';
import { useSceneCoordinator } from '../../Hooks/useSceneCoordinator';
import { createTerrainGeometryFromWorld } from '../../../Infrastructure/Adapters/GeometryFactory';
import { DEFAULT_Z_LEVELS } from '../../../Shared/Constants/zLevels';

/**
 * Material del suelo (ground)
 */
function GroundMaterial() {
  const groundMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3d2817', // Marrón tierra
        roughness: 0.9,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    [],
  );

  return groundMaterial;
}

/**
 * Material del mar
 */
function SeaMaterial() {
  const seaMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1a4f6e', // Azul oscuro
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    [],
  );

  return seaMaterial;
}

/**
 * Material del río
 */
function RiverMaterial() {
  const riverMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2980b9', // Azul más claro
        roughness: 0.2,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      }),
    [],
  );

  return riverMaterial;
}

/**
 * Material de parques
 */
function ParkMaterial() {
  const parkMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2d5016', // Verde oscuro
        roughness: 0.8,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    [],
  );

  return parkMaterial;
}

/**
 * Terreno de la ciudad
 *
 * NOTA: Este componente asume que los polígonos ya están en coordenadas canvas.
 * La conversión a world space se hace dinámicamente.
 */
export function CityTerrain() {
  const { coastline, seaPolygon, riverPolygon, parks } = useSceneData3D();
  const { isInitialized, canvasToWorld } = useSceneCoordinator();

  // Don't render until coordinator is initialized
  if (!isInitialized) return null;

  // Ground (coastline)
  const groundGeometry = useMemo(() => {
    if (!coastline || coastline.length < 3) return null;

    // Convertir a world coordinates
    const worldPolygon = coastline.map(p => {
      const world = canvasToWorld(p.x, p.y, DEFAULT_Z_LEVELS.ground);
      return new THREE.Vector3(world.x, world.y, world.z);
    });

    return createTerrainGeometryFromWorld(worldPolygon, DEFAULT_Z_LEVELS.ground);
  }, [coastline, canvasToWorld]);

  // Sea
  const seaGeometry = useMemo(() => {
    if (!seaPolygon || seaPolygon.length < 3) return null;

    const worldPolygon = seaPolygon.map(p => {
      const world = canvasToWorld(p.x, p.y, DEFAULT_Z_LEVELS.sea);
      return new THREE.Vector3(world.x, world.y, world.z);
    });

    return createTerrainGeometryFromWorld(worldPolygon, DEFAULT_Z_LEVELS.sea);
  }, [seaPolygon, canvasToWorld]);

  // River
  const riverGeometry = useMemo(() => {
    if (!riverPolygon || riverPolygon.length < 3) return null;

    const worldPolygon = riverPolygon.map(p => {
      const world = canvasToWorld(p.x, p.y, DEFAULT_Z_LEVELS.river);
      return new THREE.Vector3(world.x, world.y, world.z);
    });

    return createTerrainGeometryFromWorld(worldPolygon, DEFAULT_Z_LEVELS.river);
  }, [riverPolygon, canvasToWorld]);

  // Parks
  const parkGeometries = useMemo(() => {
    if (!parks || parks.length === 0) return [];

    return parks.map(park => {
      if (park.length < 3) return null;

      const worldPolygon = park.map(p => {
        const world = canvasToWorld(p.x, p.y, DEFAULT_Z_LEVELS.parks);
        return new THREE.Vector3(world.x, world.y, world.z);
      });

      return createTerrainGeometryFromWorld(worldPolygon, DEFAULT_Z_LEVELS.parks);
    });
  }, [parks, canvasToWorld]);

  const groundMaterial = GroundMaterial();
  const seaMaterial = SeaMaterial();
  const riverMaterial = RiverMaterial();
  const parkMaterial = ParkMaterial();

  return (
    <group name="city-terrain">
      {/* Ground */}
      {groundGeometry && <mesh geometry={groundGeometry} material={groundMaterial} />}

      {/* Sea */}
      {seaGeometry && <mesh geometry={seaGeometry} material={seaMaterial} />}

      {/* River */}
      {riverGeometry && <mesh geometry={riverGeometry} material={riverMaterial} />}

      {/* Parks */}
      {parkGeometries.map((geometry, index) =>
        geometry ? (
          <mesh key={`park-${index}`} geometry={geometry} material={parkMaterial} />
        ) : null,
      )}
    </group>
  );
}
