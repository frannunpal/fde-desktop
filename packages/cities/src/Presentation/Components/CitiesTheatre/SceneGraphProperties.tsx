/**
 * SceneGraphProperties — Live Object3D property editor for the Three.js
 * scene graph inspector.
 *
 * Reads the real THREE.Object3D from sceneObjectMap and renders:
 *   - Identity  : uuid (readonly), name (editable), type (readonly), visible
 *   - Transform : position / rotation / scale — hidden for AmbientLight /
 *                 HemisphereLight (position is meaningless); shows Direction
 *                 for DirectionalLight instead.
 *   - Material  : type selector (swaps the material), introspected numeric /
 *                 color / boolean props, and texture maps (read-only + Clear).
 *   - Light     : color, intensity, type-specific props
 *   - Camera    : FOV, near, far, zoom
 *   - Effect    : read-only userData.params
 *
 * All mutations read the Object3D imperatively via useCitiesStore.getState()
 * inside callbacks — this avoids the React lint rule that forbids mutating
 * values returned by hook selectors.
 */
import { type FC, useCallback, useState } from 'react';
import { Box, Text, Stack, Group, ActionIcon, Tooltip, Button } from '@mantine/core';
import * as THREE from 'three';
import { MathUtils } from 'three';
import {
  useCitiesStore,
  DEFAULT_FOG,
  DEFAULT_SKY,
  DEFAULT_TONE_MAPPING,
  DEFAULT_SHADOW_RENDERER,
  DEFAULT_SSAO,
  DEFAULT_BLOOM,
  DEFAULT_HEMI_LIGHT,
  DEFAULT_AMBIENT_BOOST,
} from '../../../Infrastructure/Stores/citiesStore';
import {
  SectionTitle,
  PropReadonly,
  PropText,
  PropSwitch,
  PropSlider,
  PropNumber,
  PropColor,
  PropVector3,
  PropSelect,
} from './propertyRowPrimitives';

// ── Type helpers ──────────────────────────────────────────────────────────

type Obj3D = any;

function isMesh(obj: Obj3D): boolean {
  return obj?.isMesh === true || obj?.type === 'Mesh' || obj?.type === 'InstancedMesh';
}
function isLight(obj: Obj3D): boolean {
  return obj?.isLight === true;
}
function isCamera(obj: Obj3D): boolean {
  return obj?.isCamera === true || (typeof obj?.type === 'string' && obj.type.includes('Camera'));
}
function isAmbientOrHemi(obj: Obj3D): boolean {
  return obj?.isAmbientLight === true || obj?.isHemisphereLight === true;
}

// ── Imperative object accessor ────────────────────────────────────────────
// Reads the live Object3D reference without going through hook selectors, so
// mutations on the returned reference don't trigger the React lint rule.

function getLiveObj(uuid: string | null): Obj3D {
  if (!uuid) return undefined;
  return (useCitiesStore.getState().sceneObjectMap as Record<string, any>)[uuid];
}

// ── Material type list ────────────────────────────────────────────────────

const MATERIAL_TYPES = [
  { value: 'MeshBasicMaterial', label: 'MeshBasicMaterial' },
  { value: 'MeshLambertMaterial', label: 'MeshLambertMaterial' },
  { value: 'MeshPhongMaterial', label: 'MeshPhongMaterial' },
  { value: 'MeshStandardMaterial', label: 'MeshStandardMaterial' },
  { value: 'MeshPhysicalMaterial', label: 'MeshPhysicalMaterial' },
  { value: 'MeshToonMaterial', label: 'MeshToonMaterial' },
  { value: 'MeshNormalMaterial', label: 'MeshNormalMaterial' },
];

// ── Numeric prop hints: min, max, step, label per material key ────────────

interface PropHint {
  min: number;
  max: number;
  step: number;
  label: string;
}

const MATERIAL_PROP_HINTS: Record<string, PropHint> = {
  roughness: { min: 0, max: 1, step: 0.01, label: 'Roughness' },
  metalness: { min: 0, max: 1, step: 0.01, label: 'Metalness' },
  emissiveIntensity: { min: 0, max: 5, step: 0.05, label: 'Emissive Intensity' },
  shininess: { min: 0, max: 300, step: 1, label: 'Shininess' },
  clearcoat: { min: 0, max: 1, step: 0.01, label: 'Clearcoat' },
  clearcoatRoughness: { min: 0, max: 1, step: 0.01, label: 'Clearcoat Roughness' },
  transmission: { min: 0, max: 1, step: 0.01, label: 'Transmission' },
  thickness: { min: 0, max: 10, step: 0.1, label: 'Thickness' },
  ior: { min: 1, max: 2.5, step: 0.01, label: 'IOR' },
  sheen: { min: 0, max: 1, step: 0.01, label: 'Sheen' },
  sheenRoughness: { min: 0, max: 1, step: 0.01, label: 'Sheen Roughness' },
  reflectivity: { min: 0, max: 1, step: 0.01, label: 'Reflectivity' },
  refractionRatio: { min: 0, max: 1, step: 0.01, label: 'Refraction Ratio' },
  iridescence: { min: 0, max: 1, step: 0.01, label: 'Iridescence' },
  iridescenceIOR: { min: 1, max: 3, step: 0.01, label: 'Iridescence IOR' },
  anisotropy: { min: 0, max: 1, step: 0.01, label: 'Anisotropy' },
};

// Color keys that are THREE.Color instances on a material
const MATERIAL_COLOR_KEYS = ['emissive', 'specular', 'sheenColor', 'attenuationColor'];

// Texture slots shown read-only with a Clear button
const MATERIAL_MAP_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'envMap',
  'bumpMap',
  'displacementMap',
  'alphaMap',
];

const SIDE_OPTIONS = [
  { value: '0', label: 'FrontSide' },
  { value: '1', label: 'BackSide' },
  { value: '2', label: 'DoubleSide' },
];

// ── Copy shared props when swapping material type ─────────────────────────

function cloneCompatibleMaterialProps(src: any, dst: any) {
  if (src.color && dst.color) dst.color.copy(src.color);
  if (src.opacity !== undefined) dst.opacity = src.opacity;
  if (src.transparent !== undefined) dst.transparent = src.transparent;
  if (src.side !== undefined) dst.side = src.side;
  if (src.wireframe !== undefined) dst.wireframe = src.wireframe;
  if (src.alphaTest !== undefined) dst.alphaTest = src.alphaTest;
  if (src.depthWrite !== undefined) dst.depthWrite = src.depthWrite;
  if (src.depthTest !== undefined) dst.depthTest = src.depthTest;
  for (const key of MATERIAL_MAP_KEYS) {
    if (src[key] != null && dst[key] !== undefined) dst[key] = src[key];
  }
}

// ── Main component ────────────────────────────────────────────────────────

export const SceneGraphProperties: FC = () => {
  // UUID drives re-renders; the actual mutations use getLiveObj() imperatively
  const selectedUuid = useCitiesStore(s => s.selectedObjectUuid);

  // Subscribe to animated fields written by useDayNightCycle so the panel
  // stays in sync when time-of-day changes light/fog values in the background.
  useCitiesStore(s => s.sunAngle);
  useCitiesStore(s => s.sunElevation);
  useCitiesStore(s => s.sunColor);
  useCitiesStore(s => s.ambientIntensity);
  useCitiesStore(s => s.directionalIntensity);
  useCitiesStore(s => s.fogDensity);
  useCitiesStore(s => s.fogColor);
  useCitiesStore(s => s.toneMappingExposure);

  // Bump counter forces re-render after mutations
  const [, setRenderVersion] = useState(0);
  const bump = useCallback(() => setRenderVersion(v => v + 1), []);

  // ── Read obj for render (display values only) ─────────────────────────
  const obj: Obj3D = getLiveObj(selectedUuid);

  const mesh = isMesh(obj);
  const light = isLight(obj);
  const camera = isCamera(obj);
  const effect = obj?.userData?.isEffect === true;
  const config = obj?.userData?.isConfig === true;
  const hemiLight = obj?.isHemisphereLight === true;
  const isBaseHemiLight = obj?.isHemisphereLight === true && obj?.userData?.isBaseLight === true;
  const dirLight = obj?.isDirectionalLight === true;
  const ptLight = obj?.isPointLight === true;
  const spotLight = obj?.isSpotLight === true;
  const ambientOrHemi = isAmbientOrHemi(obj);

  // ── Mutation helpers — always re-fetch obj to avoid lint rule ─────────

  const mutate = useCallback(
    (prop: string, value: any) => {
      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
      if (!o) return;
      const parts = prop.split('.');
      let target: any = o;
      for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
      target[parts[parts.length - 1]] = value;
      bump();
    },
    [bump],
  );

  const toggleVisible = useCallback(() => {
    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
    if (!o) return;
    o.visible = !o.visible;
    bump();
  }, [bump]);

  const setName = useCallback(
    (v: string) => {
      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
      if (!o) return;
      o.name = v;
      bump();
    },
    [bump],
  );

  const resetDefaults = useCallback(() => {
    const store = useCitiesStore.getState();
    const o = getLiveObj(store.selectedObjectUuid);
    if (!o) return;

    // Reset transform on live object
    if (o.position) o.position.set(0, 0, 0);
    if (o.rotation) o.rotation.set(0, 0, 0);
    if (o.scale) o.scale.set(1, 1, 1);
    o.visible = true;

    // If this object has a linked schema node, reset its values to schema defaults
    const schemaNodeId: string | undefined =
      o.userData?.schemaNodeId ?? store.sceneNodes.find(n => n.id === o.userData?.nodeId)?.id;
    if (schemaNodeId) {
      store.resetNodeValues(schemaNodeId);
    } else if (o.userData?.fromSchema) {
      // Fallback: find by type match
      const typeToSchema: Record<string, string> = {
        AmbientLight: 'ambient-light',
        DirectionalLight: 'directional-light',
        PointLight: 'point-light',
        SpotLight: 'spot-light',
        RectAreaLight: 'rect-area-light',
        HemisphereLight: 'hemisphere-light',
        Fog: 'fog',
      };
      const schemaType = typeToSchema[o.type];
      if (schemaType) {
        const node = store.sceneNodes.find(n => n.schemaType === schemaType);
        if (node) store.resetNodeValues(node.id);
      }
    }

    bump();
  }, [bump]);

  // Reset the schema node values (color, intensity, etc.) for the selected object
  const resetSchemaNode = useCallback(() => {
    const store = useCitiesStore.getState();
    const o = getLiveObj(store.selectedObjectUuid);
    if (!o) return;
    const schemaNodeId: string | undefined =
      o.userData?.schemaNodeId ?? store.sceneNodes.find(n => n.id === o.userData?.nodeId)?.id;
    if (schemaNodeId) {
      store.resetNodeValues(schemaNodeId);
      bump();
    }
  }, [bump]);

  const handleDelete = useCallback(() => {
    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
    if (!o) return;
    const name = o.name || o.type;
    if (!window.confirm(`Remove "${name}" from the scene? This cannot be undone.`)) return;

    // Objects created via SCENE_ELEMENT_SCHEMAS carry userData.fromSchema.
    // For those, remove the schema node so R3F stops rendering them.
    if (o.userData?.fromSchema) {
      const schemaNodeId: string | undefined = o.userData.schemaNodeId;
      const store = useCitiesStore.getState();
      if (schemaNodeId) {
        store.removeSceneNode(schemaNodeId);
      } else {
        // Find the matching schema node by matching the object type to a schemaType
        const typeToSchema: Record<string, string> = {
          SpotLight: 'spot-light',
          RectAreaLight: 'rect-area-light',
          HemisphereLight: 'hemisphere-light',
          PointLight: 'point-light',
        };
        const schemaType = typeToSchema[o.type];
        if (schemaType) {
          const node = store.sceneNodes.find(n => n.schemaType === schemaType);
          if (node) store.removeSceneNode(node.id);
        }
      }
    } else {
      // Native scene object — remove directly from the Three.js hierarchy
      o.removeFromParent();
    }

    useCitiesStore.getState().setSelectedObjectUuid(null);
    bump();
  }, [bump]);

  const handleFlyTo = useCallback(() => {
    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
    if (!o?.position) return;
    const pos = o.position as THREE.Vector3;
    useCitiesStore.getState().setThreeFlyToTarget({ x: pos.x, y: pos.y, z: pos.z });
  }, []);

  const swapMaterial = useCallback(
    (newType: string) => {
      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
      if (!o?.material) return;
      const Ctor = (THREE as any)[newType];
      if (!Ctor) return;
      const newMat = new Ctor();
      cloneCompatibleMaterialProps(o.material, newMat);
      const old = o.material;
      o.material = newMat;
      old.dispose();
      bump();
    },
    [bump],
  );

  if (!selectedUuid || !obj) {
    return (
      <Box style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Text size="sm" c="dimmed" fs="italic">
          Select an object in the Scene Graph tree
        </Text>
      </Box>
    );
  }

  return (
    <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <Group gap={6} mb={4} justify="space-between">
        <Text size="sm" fw={600} lineClamp={1}>
          {obj.name || obj.type}
        </Text>
        <Group gap={4}>
          <Tooltip label={obj.visible ? 'Hide' : 'Show'} withArrow>
            <ActionIcon
              size="sm"
              variant="subtle"
              color={obj.visible ? 'blue' : 'gray'}
              onClick={toggleVisible}
            >
              {obj.visible ? '👁' : '—'}
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Fly to object" withArrow>
            <ActionIcon size="sm" variant="subtle" color="blue" onClick={handleFlyTo}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Reset transform" withArrow>
            <ActionIcon size="sm" variant="subtle" color="gray" onClick={resetDefaults}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="1 4 1 10 7 10" />
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
              </svg>
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Remove from scene" withArrow>
            <ActionIcon size="sm" variant="subtle" color="red" onClick={handleDelete}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </svg>
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      <Text size="xs" c="dimmed" mb={8}>
        {obj.type}
      </Text>

      <Box style={{ flex: 1, overflow: 'auto' }}>
        <Stack gap={6}>
          {/* ── Identity ──────────────────────────────────────────────── */}
          <SectionTitle title="Identity" />
          <PropReadonly label="UUID" value={obj.uuid} />
          <PropText label="Name" value={obj.name || ''} onChange={setName} />
          <PropReadonly label="Type" value={obj.type} />
          <PropSwitch label="Visible" value={obj.visible ?? true} onChange={toggleVisible} />

          {/* ── Transform ─────────────────────────────────────────────── */}
          {/* Hidden for AmbientLight / HemisphereLight (no meaningful position) */}
          {obj.position && !ambientOrHemi && (
            <>
              <SectionTitle
                title="Transform"
                onReset={() => {
                  const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                  if (!o) return;
                  o.position?.set(0, 0, 0);
                  o.rotation?.set(0, 0, 0);
                  o.scale?.set(1, 1, 1);
                  bump();
                }}
              />

              {dirLight ? (
                // DirectionalLight: position is used as the light direction vector
                <>
                  <Text size="xs" c="dimmed" fs="italic" mb={2}>
                    Light points from this position toward the origin
                  </Text>
                  <PropVector3
                    label="Direction"
                    x={obj.position.x}
                    y={obj.position.y}
                    z={obj.position.z}
                    step={0.1}
                    onChange={(comp, v) => mutate(`position.${comp}`, v)}
                  />
                </>
              ) : (
                <>
                  <PropVector3
                    label="Position"
                    x={obj.position.x}
                    y={obj.position.y}
                    z={obj.position.z}
                    step={1}
                    onChange={(comp, v) => mutate(`position.${comp}`, v)}
                  />
                  <PropVector3
                    label="Rotation"
                    x={MathUtils.radToDeg(obj.rotation?.x ?? 0)}
                    y={MathUtils.radToDeg(obj.rotation?.y ?? 0)}
                    z={MathUtils.radToDeg(obj.rotation?.z ?? 0)}
                    step={1}
                    suffix="°"
                    onChange={(comp, v) => {
                      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                      if (o?.rotation) {
                        o.rotation[comp] = MathUtils.degToRad(v);
                        bump();
                      }
                    }}
                  />
                  <PropVector3
                    label="Scale"
                    x={obj.scale?.x ?? 1}
                    y={obj.scale?.y ?? 1}
                    z={obj.scale?.z ?? 1}
                    step={0.1}
                    min={0.001}
                    onChange={(comp, v) => mutate(`scale.${comp}`, v)}
                  />
                </>
              )}
            </>
          )}

          {/* ── Material (Mesh) ────────────────────────────────────────── */}
          {mesh && obj.material && (
            <>
              <SectionTitle
                title="Material"
                onReset={() => {
                  const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                  if (!o?.isMesh) return;
                  const old = o.material as THREE.Material;
                  o.material = new THREE.MeshStandardMaterial({ color: 0xcccccc });
                  old.dispose();
                  bump();
                }}
              />

              <PropSelect
                label="Type"
                value={obj.material.type || 'MeshStandardMaterial'}
                options={MATERIAL_TYPES}
                onChange={swapMaterial}
              />

              {obj.material.color && (
                <PropColor
                  label="Color"
                  value={`#${obj.material.color.getHexString()}`}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (o?.material?.color) {
                      o.material.color.set(v);
                      o.material.needsUpdate = true;
                      bump();
                    }
                  }}
                />
              )}

              {obj.material.opacity !== undefined && (
                <PropSlider
                  label="Opacity"
                  value={obj.material.opacity}
                  min={0}
                  max={1}
                  step={0.01}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (!o?.material) return;
                    o.material.opacity = v;
                    o.material.transparent = v < 1;
                    o.material.needsUpdate = true;
                    bump();
                  }}
                />
              )}

              {/* Per-type numeric props via introspection */}
              {Object.entries(MATERIAL_PROP_HINTS).map(([key, hint]) => {
                if (obj.material[key] === undefined) return null;
                return (
                  <PropSlider
                    key={key}
                    label={hint.label}
                    value={obj.material[key] as number}
                    min={hint.min}
                    max={hint.max}
                    step={hint.step}
                    onChange={v => {
                      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                      if (!o?.material) return;
                      o.material[key] = v;
                      o.material.needsUpdate = true;
                      bump();
                    }}
                  />
                );
              })}

              {/* THREE.Color properties (emissive, specular, etc.) */}
              {MATERIAL_COLOR_KEYS.map(key => {
                const c = obj.material[key];
                if (!c?.isColor) return null;
                return (
                  <PropColor
                    key={key}
                    label={key.charAt(0).toUpperCase() + key.slice(1)}
                    value={`#${c.getHexString()}`}
                    onChange={v => {
                      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                      if (!o?.material?.[key]?.isColor) return;
                      o.material[key].set(v);
                      o.material.needsUpdate = true;
                      bump();
                    }}
                  />
                );
              })}

              <PropSwitch
                label="Wireframe"
                value={obj.material.wireframe ?? false}
                onChange={v => {
                  const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                  if (!o?.material) return;
                  o.material.wireframe = v;
                  o.material.needsUpdate = true;
                  bump();
                }}
              />

              <PropSwitch
                label="Flat Shading"
                value={obj.material.flatShading ?? false}
                onChange={v => {
                  const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                  if (!o?.material) return;
                  o.material.flatShading = v;
                  o.material.needsUpdate = true;
                  bump();
                }}
              />

              <PropSelect
                label="Side"
                value={String(obj.material.side ?? 0)}
                options={SIDE_OPTIONS}
                onChange={v => {
                  const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                  if (!o?.material) return;
                  o.material.side = parseInt(v, 10);
                  o.material.needsUpdate = true;
                  bump();
                }}
              />

              <PropSwitch
                label="Cast Shadow"
                value={obj.castShadow ?? false}
                onChange={v => mutate('castShadow', v)}
              />
              <PropSwitch
                label="Receive Shadow"
                value={obj.receiveShadow ?? false}
                onChange={v => mutate('receiveShadow', v)}
              />

              {/* Texture maps — read-only name + Clear */}
              {MATERIAL_MAP_KEYS.some(k => obj.material[k] != null) && (
                <>
                  <SectionTitle title="Texture Maps" />
                  {MATERIAL_MAP_KEYS.map(key => {
                    const tex = obj.material[key];
                    if (!tex) return null;
                    return (
                      <Group key={key} justify="space-between" gap="xs">
                        <Text size="xs" c="dimmed" style={{ minWidth: 90 }}>
                          {key}
                        </Text>
                        <Text
                          size="xs"
                          style={{
                            flex: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontFamily: 'monospace',
                            fontSize: 10,
                          }}
                        >
                          {tex.name || tex.uuid?.slice(0, 8) || 'texture'}
                        </Text>
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          color="red"
                          onClick={() => {
                            const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                            if (!o?.material) return;
                            o.material[key] = null;
                            o.material.needsUpdate = true;
                            bump();
                          }}
                        >
                          Clear
                        </Button>
                      </Group>
                    );
                  })}
                </>
              )}
            </>
          )}

          {/* ── Light ──────────────────────────────────────────────────── */}
          {light && (
            <>
              <SectionTitle title="Light" onReset={resetSchemaNode} />

              {obj.color && (
                <PropColor
                  label="Color"
                  value={`#${obj.color.getHexString()}`}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (o?.color) {
                      o.color.set(v);
                      // Bidirectional: keep store in sync so useDayNightCycle
                      // doesn't overwrite on the next rAF tick.
                      if (o.isDirectionalLight) useCitiesStore.setState({ sunColor: v });
                      bump();
                    }
                  }}
                />
              )}

              {obj.intensity !== undefined && (
                <PropSlider
                  label="Intensity"
                  value={obj.intensity}
                  min={0}
                  max={10}
                  step={0.1}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (!o) return;
                    o.intensity = v;
                    // Bidirectional: keep the matching store field in sync.
                    if (o.isAmbientLight) useCitiesStore.setState({ ambientIntensity: v });
                    else if (o.isDirectionalLight)
                      useCitiesStore.setState({ directionalIntensity: v });
                    bump();
                  }}
                />
              )}

              {hemiLight && obj.groundColor && (
                <PropColor
                  label="Ground Color"
                  value={`#${obj.groundColor.getHexString()}`}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (o?.groundColor) {
                      o.groundColor.set(v);
                      bump();
                    }
                  }}
                />
              )}

              {(ptLight || spotLight) && (
                <>
                  {obj.distance !== undefined && (
                    <PropNumber
                      label="Distance"
                      value={obj.distance}
                      min={0}
                      max={10000}
                      step={1}
                      onChange={v => mutate('distance', v)}
                    />
                  )}
                  {obj.decay !== undefined && (
                    <PropSlider
                      label="Decay"
                      value={obj.decay}
                      min={0}
                      max={10}
                      step={0.1}
                      onChange={v => mutate('decay', v)}
                    />
                  )}
                </>
              )}

              {spotLight && (
                <>
                  {obj.angle !== undefined && (
                    <PropSlider
                      label="Angle"
                      value={MathUtils.radToDeg(obj.angle)}
                      min={0}
                      max={90}
                      step={1}
                      onChange={v => {
                        const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                        if (o) {
                          o.angle = MathUtils.degToRad(v);
                          bump();
                        }
                      }}
                    />
                  )}
                  {obj.penumbra !== undefined && (
                    <PropSlider
                      label="Penumbra"
                      value={obj.penumbra}
                      min={0}
                      max={1}
                      step={0.01}
                      onChange={v => mutate('penumbra', v)}
                    />
                  )}
                </>
              )}

              {dirLight && obj.shadow && (
                <>
                  <SectionTitle title="Shadow" />
                  <PropNumber
                    label="Bias"
                    value={obj.shadow.bias ?? -0.007}
                    min={-0.01}
                    max={0.01}
                    step={0.001}
                    onChange={v => mutate('shadow.bias', v)}
                  />
                  <PropSlider
                    label="Radius"
                    value={obj.shadow.radius ?? 3}
                    min={0}
                    max={16}
                    step={1}
                    onChange={v => mutate('shadow.radius', v)}
                  />
                  <PropNumber
                    label="Map Size"
                    value={obj.shadow.mapSize?.x ?? 2048}
                    min={256}
                    max={8192}
                    step={512}
                    onChange={v => {
                      const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                      if (!o?.shadow) return;
                      o.shadow.mapSize.set(v, v);
                      if (o.shadow.map) o.shadow.map.needsUpdate = true;
                      bump();
                    }}
                  />
                </>
              )}
            </>
          )}

          {/* ── Base Hemisphere Light ──────────────────────────────────── */}
          {isBaseHemiLight && <BaseLightEditor />}

          {/* ── Effect ─────────────────────────────────────────────────── */}
          {effect && <EffectEditor effectType={obj.userData.effectType} />}
          {config && (
            <ConfigEditor configType={obj.userData.configType} params={obj.userData.params} />
          )}

          {/* ── Camera ─────────────────────────────────────────────────── */}
          {camera && (
            <>
              <SectionTitle title="Camera" onReset={resetSchemaNode} />
              {obj.fov !== undefined && (
                <PropSlider
                  label="FOV"
                  value={obj.fov}
                  min={1}
                  max={180}
                  step={1}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (!o) return;
                    o.fov = v;
                    o.updateProjectionMatrix?.();
                    bump();
                  }}
                />
              )}
              {obj.near !== undefined && (
                <PropSlider
                  label="Near"
                  value={obj.near}
                  min={0.01}
                  max={1000}
                  step={0.1}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (!o) return;
                    o.near = v;
                    o.updateProjectionMatrix?.();
                    bump();
                  }}
                />
              )}
              {obj.far !== undefined && (
                <PropSlider
                  label="Far"
                  value={obj.far}
                  min={100}
                  max={1000000}
                  step={100}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (!o) return;
                    o.far = v;
                    o.updateProjectionMatrix?.();
                    bump();
                  }}
                />
              )}
              {obj.zoom !== undefined && (
                <PropSlider
                  label="Zoom"
                  value={obj.zoom}
                  min={0.01}
                  max={10}
                  step={0.01}
                  onChange={v => {
                    const o = getLiveObj(useCitiesStore.getState().selectedObjectUuid);
                    if (!o) return;
                    o.zoom = v;
                    o.updateProjectionMatrix?.();
                    bump();
                  }}
                />
              )}
            </>
          )}
        </Stack>
      </Box>
    </Box>
  );
};

// ── EffectEditor ─────────────────────────────────────────────────────────────
// Renders editable sliders for SSAO, Bloom, and ContactShadows effects,
// reading from and writing to the Zustand store so ThreeRenderer stays in sync.

const EffectEditor: FC<{ effectType: string }> = ({ effectType }) => {
  const ssaoSamples = useCitiesStore(s => s.ssaoSamples);
  const ssaoRings = useCitiesStore(s => s.ssaoRings);
  const ssaoRadius = useCitiesStore(s => s.ssaoRadius);
  const ssaoIntensity = useCitiesStore(s => s.ssaoIntensity);
  const ssaoBias = useCitiesStore(s => s.ssaoBias);
  const ssaoLuminanceInfluence = useCitiesStore(s => s.ssaoLuminanceInfluence);
  const ssaoColor = useCitiesStore(s => s.ssaoColor);
  const bloomLuminanceThreshold = useCitiesStore(s => s.bloomLuminanceThreshold);
  const bloomLuminanceSmoothing = useCitiesStore(s => s.bloomLuminanceSmoothing);
  const bloomIntensityOverride = useCitiesStore(s => s.bloomIntensityOverride);
  const bloomRadius = useCitiesStore(s => s.bloomRadius);
  const bloomLevels = useCitiesStore(s => s.bloomLevels);
  const bloomMipmapBlur = useCitiesStore(s => s.bloomMipmapBlur);
  const store = useCitiesStore.getState();

  if (effectType === 'SSAO') {
    return (
      <>
        <SectionTitle title="SSAO" onReset={() => useCitiesStore.setState({ ...DEFAULT_SSAO })} />
        <PropSlider
          label="Samples"
          value={ssaoSamples}
          min={4}
          max={64}
          step={1}
          onChange={v => store.setSsaoSamples(v)}
        />
        <PropSlider
          label="Rings"
          value={ssaoRings}
          min={1}
          max={8}
          step={1}
          onChange={v => store.setSsaoRings(v)}
        />
        <PropSlider
          label="Radius"
          value={ssaoRadius}
          min={0.01}
          max={2}
          step={0.01}
          onChange={v => store.setSsaoRadius(v)}
        />
        <PropSlider
          label="Intensity"
          value={ssaoIntensity}
          min={0}
          max={50}
          step={0.5}
          onChange={v => store.setSsaoIntensity(v)}
        />
        <PropSlider
          label="Bias"
          value={ssaoBias}
          min={0}
          max={1}
          step={0.01}
          onChange={v => store.setSsaoBias(v)}
        />
        <PropSlider
          label="Lum. Influence"
          value={ssaoLuminanceInfluence}
          min={0}
          max={1}
          step={0.01}
          onChange={v => store.setSsaoLuminanceInfluence(v)}
        />
        <PropColor
          label="AO Color"
          value={ssaoColor || '#000000'}
          onChange={v => store.setSsaoColor(v === '#000000' ? '' : v)}
        />
      </>
    );
  }

  if (effectType === 'Bloom') {
    return (
      <>
        <SectionTitle title="Bloom" onReset={() => useCitiesStore.setState({ ...DEFAULT_BLOOM })} />
        <PropSlider
          label="Lum. Threshold"
          value={bloomLuminanceThreshold}
          min={0}
          max={2}
          step={0.01}
          onChange={v => store.setBloomLuminanceThreshold(v)}
        />
        <PropSlider
          label="Lum. Smoothing"
          value={bloomLuminanceSmoothing}
          min={0}
          max={1}
          step={0.01}
          onChange={v => store.setBloomLuminanceSmoothing(v)}
        />
        <PropSlider
          label="Intensity"
          value={bloomIntensityOverride}
          min={0}
          max={5}
          step={0.05}
          onChange={v => store.setBloomIntensityOverride(v)}
        />
        <PropSlider
          label="Radius"
          value={bloomRadius}
          min={0}
          max={2}
          step={0.01}
          onChange={v => store.setBloomRadius(v)}
        />
        <PropSlider
          label="Levels"
          value={bloomLevels}
          min={1}
          max={16}
          step={1}
          onChange={v => store.setBloomLevels(v)}
        />
        <PropSwitch
          label="Mipmap Blur"
          value={bloomMipmapBlur}
          onChange={v => store.setBloomMipmapBlur(v)}
        />
      </>
    );
  }

  if (effectType === 'ContactShadows') {
    return (
      <>
        <SectionTitle title="Contact Shadows" />
        <Text size="xs" c="dimmed" fs="italic">
          Contact shadow parameters are configured via the shadow settings node.
        </Text>
      </>
    );
  }

  return (
    <>
      <SectionTitle title={effectType || 'Effect'} />
      <Text size="xs" c="dimmed" fs="italic">
        No editable parameters for this effect.
      </Text>
    </>
  );
};

// ── BaseLightEditor — store-driven editor for the base hemisphere light ─────

const BaseLightEditor: FC = () => {
  const skyColor = useCitiesStore(s => s.hemiLightSkyColor);
  const groundColor = useCitiesStore(s => s.hemiLightGroundColor);
  const intensity = useCitiesStore(s => s.hemiLightIntensity);
  const ambientBoost = useCitiesStore(s => s.ambientBoostFactor);
  const store = useCitiesStore.getState();

  const handleReset = () => {
    useCitiesStore.setState({
      ...DEFAULT_HEMI_LIGHT,
      ambientBoostFactor: DEFAULT_AMBIENT_BOOST,
    });
  };

  return (
    <>
      <SectionTitle title="Hemisphere Light" onReset={handleReset} />
      <PropColor label="Sky Color" value={skyColor} onChange={v => store.setHemiLightSkyColor(v)} />
      <PropColor
        label="Ground Color"
        value={groundColor}
        onChange={v => store.setHemiLightGroundColor(v)}
      />
      <PropSlider
        label="Intensity"
        value={intensity}
        min={0}
        max={5}
        step={0.05}
        onChange={v => store.setHemiLightIntensity(v)}
      />
      <SectionTitle title="Ambient Boost" />
      <PropSlider
        label="Boost Factor"
        value={ambientBoost}
        min={0}
        max={5}
        step={0.05}
        onChange={v => store.setAmbientBoostFactor(v)}
      />
    </>
  );
};

// ── Config Editor — scene-level settings (fog, tone-mapping, shadow, sky) ──

function useSchemaNodeProp<T>(schemaType: string, key: string, fallback: T): T {
  return useCitiesStore(s => {
    const node = s.sceneNodes.find(n => n.schemaType === schemaType);
    return (node?.values?.[key] as T) ?? fallback;
  });
}

function setSchemaNodeProp(schemaType: string, key: string, value: unknown) {
  const store = useCitiesStore.getState();
  const node = store.sceneNodes.find(n => n.schemaType === schemaType);
  if (node) store.updateNodeProperty(node.id, key, value as string);
}

const ConfigEditorFog: FC = () => {
  const fogEnabled = useSchemaNodeProp<boolean>('fog', 'enabled', true);
  const fogColor = useSchemaNodeProp<string>('fog', 'color', '#f0ece0');
  const fogDensity = useSchemaNodeProp<number>('fog', 'density', 0.0002);
  const fogNear = useSchemaNodeProp<number>('fog', 'near', 50);
  const fogFar = useSchemaNodeProp<number>('fog', 'far', 800);
  const handleReset = () => {
    setSchemaNodeProp('fog', 'enabled', DEFAULT_FOG.fogEnabled);
    setSchemaNodeProp('fog', 'color', DEFAULT_FOG.fogColor);
    setSchemaNodeProp('fog', 'density', DEFAULT_FOG.fogDensity);
    setSchemaNodeProp('fog', 'near', DEFAULT_FOG.fogNear);
    setSchemaNodeProp('fog', 'far', DEFAULT_FOG.fogFar);
  };
  return (
    <>
      <SectionTitle title="Fog" onReset={handleReset} />
      <PropSwitch
        label="Enabled"
        value={fogEnabled}
        onChange={v => setSchemaNodeProp('fog', 'enabled', v)}
      />
      <PropColor
        label="Color"
        value={fogColor}
        onChange={v => setSchemaNodeProp('fog', 'color', v)}
      />
      <PropSlider
        label="Density"
        value={fogDensity}
        min={0}
        max={0.01}
        step={0.0001}
        onChange={v => setSchemaNodeProp('fog', 'density', v)}
      />
      <PropSlider
        label="Near"
        value={fogNear}
        min={0}
        max={500}
        step={10}
        onChange={v => setSchemaNodeProp('fog', 'near', v)}
      />
      <PropSlider
        label="Far"
        value={fogFar}
        min={100}
        max={2000}
        step={10}
        onChange={v => setSchemaNodeProp('fog', 'far', v)}
      />
    </>
  );
};

const TM_TYPES: { value: string; label: string }[] = [
  { value: '0', label: 'None' },
  { value: '1', label: 'Linear' },
  { value: '2', label: 'Reinhard' },
  { value: '3', label: 'Cineon' },
  { value: '4', label: 'ACES Filmic' },
  { value: '6', label: 'AgX' },
  { value: '7', label: 'Neutral' },
];

const ConfigEditorToneMapping: FC = () => {
  const tmType = useCitiesStore(s => s.toneMappingType);
  const exposure = useCitiesStore(s => s.toneMappingExposure);
  const contrast = useCitiesStore(s => s.toneMappingContrast);
  const saturation = useCitiesStore(s => s.toneMappingSaturation);
  const store = useCitiesStore.getState();
  return (
    <>
      <SectionTitle
        title="Tone Mapping"
        onReset={() => useCitiesStore.setState({ ...DEFAULT_TONE_MAPPING })}
      />
      <PropSelect
        label="Algorithm"
        value={String(tmType)}
        options={TM_TYPES}
        onChange={v => store.setToneMappingType(Number(v))}
      />
      <PropSlider
        label="Exposure"
        value={exposure}
        min={0.1}
        max={5}
        step={0.05}
        onChange={v => store.setToneMappingExposure(v)}
      />
      <PropSlider
        label="Contrast"
        value={contrast}
        min={0}
        max={3}
        step={0.05}
        onChange={v => store.setToneMappingContrast(v)}
      />
      <PropSlider
        label="Saturation"
        value={saturation}
        min={0}
        max={3}
        step={0.05}
        onChange={v => store.setToneMappingSaturation(v)}
      />
    </>
  );
};

const SHADOW_MAP_TYPES: { value: string; label: string }[] = [
  { value: '0', label: 'Basic' },
  { value: '1', label: 'PCF' },
  { value: '2', label: 'PCF Soft' },
  { value: '3', label: 'VSM' },
];

const ConfigEditorShadow: FC = () => {
  const enabled = useSchemaNodeProp<boolean>('shadow-settings', 'enabled', true);
  const mapSize = useSchemaNodeProp<number>('shadow-settings', 'mapSize', 2048);
  const bias = useSchemaNodeProp<number>('shadow-settings', 'bias', -0.007);
  const radius = useSchemaNodeProp<number>('shadow-settings', 'pcfRadius', 3);
  const shadowMapType = useCitiesStore(s => s.shadowMapType);
  const normalBias = useCitiesStore(s => s.shadowNormalBias);
  const store = useCitiesStore.getState();
  return (
    <>
      <SectionTitle
        title="Shadow Settings"
        onReset={() => {
          const node = useCitiesStore
            .getState()
            .sceneNodes.find(n => n.schemaType === 'shadow-settings');
          if (node) useCitiesStore.getState().resetNodeValues(node.id);
          useCitiesStore.setState({ ...DEFAULT_SHADOW_RENDERER });
        }}
      />
      <PropSwitch
        label="Enabled"
        value={enabled}
        onChange={v => setSchemaNodeProp('shadow-settings', 'enabled', v)}
      />
      <PropSelect
        label="Map Type"
        value={String(shadowMapType)}
        options={SHADOW_MAP_TYPES}
        onChange={v => store.setShadowMapType(Number(v))}
      />
      <PropSelect
        label="Map Size"
        value={String(mapSize)}
        options={['256', '512', '1024', '2048', '4096'].map(v => ({ value: v, label: v }))}
        onChange={v => setSchemaNodeProp('shadow-settings', 'mapSize', Number(v))}
      />
      <PropSlider
        label="Bias"
        value={bias}
        min={-0.01}
        max={0.01}
        step={0.0001}
        onChange={v => setSchemaNodeProp('shadow-settings', 'bias', v)}
      />
      <PropSlider
        label="Normal Bias"
        value={normalBias}
        min={0}
        max={0.1}
        step={0.001}
        onChange={v => store.setShadowNormalBias(v)}
      />
      <PropSlider
        label="PCF Radius"
        value={radius}
        min={0}
        max={16}
        step={1}
        onChange={v => setSchemaNodeProp('shadow-settings', 'pcfRadius', v)}
      />
    </>
  );
};

const ConfigEditorSky: FC = () => {
  const turbidity = useCitiesStore(s => s.skyTurbidity);
  const rayleigh = useCitiesStore(s => s.skyRayleigh);
  const mieCoeff = useCitiesStore(s => s.skyMieCoefficient);
  const mieDirG = useCitiesStore(s => s.skyMieDirectionalG);
  const store = useCitiesStore.getState();
  return (
    <>
      <SectionTitle title="Sky" onReset={() => useCitiesStore.setState({ ...DEFAULT_SKY })} />
      <PropSlider
        label="Turbidity"
        value={turbidity}
        min={0}
        max={20}
        step={0.1}
        onChange={v => store.setSkyTurbidity(v)}
      />
      <PropSlider
        label="Rayleigh"
        value={rayleigh}
        min={0}
        max={4}
        step={0.05}
        onChange={v => store.setSkyRayleigh(v)}
      />
      <PropSlider
        label="Mie Coeff"
        value={mieCoeff}
        min={0}
        max={0.1}
        step={0.001}
        onChange={v => store.setSkyMieCoefficient(v)}
      />
      <PropSlider
        label="Mie Dir G"
        value={mieDirG}
        min={0}
        max={1}
        step={0.01}
        onChange={v => store.setSkyMieDirectionalG(v)}
      />
    </>
  );
};

const ConfigEditor: FC<{ configType: string; params: Record<string, any> }> = ({
  configType,
  params: _params,
}) => {
  if (configType === 'fog') return <ConfigEditorFog />;
  if (configType === 'tone-mapping') return <ConfigEditorToneMapping />;
  if (configType === 'shadow-settings') return <ConfigEditorShadow />;
  if (configType === 'sky') return <ConfigEditorSky />;
  return (
    <>
      <SectionTitle title={configType || 'Config'} />
      <Text size="xs" c="dimmed" fs="italic">
        No editable parameters for this config.
      </Text>
    </>
  );
};
