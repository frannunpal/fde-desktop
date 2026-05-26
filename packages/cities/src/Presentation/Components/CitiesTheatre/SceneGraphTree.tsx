/**
 * SceneGraphTree — Live outliner for the Three.js scene graph.
 *
 * Visual style matches SceneOutliner (deck.gl outliner): collapsible groups
 * with chevron, SVG eye toggle, type-based emoji icon, label.
 *
 * Categorization is purely automatic and based on Three.js object types:
 *   - Lighting  → all *Light instances (AmbientLight, DirectionalLight, …)
 *   - Cameras   → all *Camera instances
 *   - Scene     → the rest of the hierarchy, rendered as a real tree
 *
 * Nothing is filtered by name — every object that exists in the live R3F scene
 * shows up. New scene additions appear automatically on the next snapshot.
 *
 * Consumed by CitiesTheatre when viewMode === '3d-three'.
 */
import { type FC, useCallback, useMemo, useState } from 'react';
import { Box, Text, Collapse, UnstyledButton, Menu } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import type { SceneGraphNode } from '../../SceneGraph/sceneGraphTypes';
import {
  getSchemasByCategory,
  type SceneElementSchema,
} from '../../SceneGraph/sceneElementSchemas';

// ── Property groups shown in the Properties section ─────────────────────────

const PROPERTY_GROUPS = [
  { name: 'Buildings', label: 'Buildings', icon: '🏢' },
  { name: 'Scanner', label: 'Scanner', icon: '📡' },
  { name: 'Roads', label: 'Roads', icon: '🛣️' },
  { name: 'Water', label: 'Water', icon: '🌊' },
  { name: 'Parks', label: 'Parks', icon: '🌳' },
] as const;

// ============================================================================
// Icons
// ============================================================================

const EyeOpen = () => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx={12} cy={12} r={3} />
  </svg>
);

const EyeClosed = () => (
  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <line x1={1} y1={1} x2={23} y2={23} />
  </svg>
);

const Chevron = ({ open, faded = false }: { open: boolean; faded?: boolean }) => (
  <svg
    width={10}
    height={10}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    style={{
      transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
      transition: 'transform 0.15s',
      opacity: faded ? 0.5 : 1,
      flexShrink: 0,
    }}
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// ============================================================================
// Icon by Three.js object type — purely data-driven, no name lookups
// ============================================================================

const TYPE_ICONS: Record<string, string> = {
  Scene: '🌍',
  Group: '📁',
  Mesh: '◾',
  InstancedMesh: '◾',
  SkinnedMesh: '◾',
  AmbientLight: '💡',
  DirectionalLight: '☀️',
  HemisphereLight: '🌐',
  PointLight: '🔦',
  SpotLight: '🔦',
  RectAreaLight: '💡',
  LightProbe: '💡',
  Sky: '⛅',
  PerspectiveCamera: '📷',
  OrthographicCamera: '📷',
  LineSegments: '➖',
  Line: '➖',
  Points: '⋯',
  Sprite: '🖼️',
  Bone: '🦴',
  Object3D: '⬡',
};

function getIcon(type: string): string {
  return TYPE_ICONS[type] ?? '⬡';
}

// ============================================================================
// Type-based classification (no name matching)
// ============================================================================

function isLight(type: string): boolean {
  return type.endsWith('Light') || type === 'LightProbe';
}

function isCamera(type: string): boolean {
  return type.endsWith('Camera');
}

// ============================================================================
// Walk helpers
// ============================================================================

/** Collect every descendant matching a predicate (depth-first). */
function collect(
  root: SceneGraphNode,
  predicate: (n: SceneGraphNode) => boolean,
): SceneGraphNode[] {
  const out: SceneGraphNode[] = [];
  const walk = (n: SceneGraphNode) => {
    if (predicate(n)) out.push(n);
    for (const c of n.children) walk(c);
  };
  walk(root);
  return out;
}

// ============================================================================
// Node Row — leaf or container row, matches SceneOutliner look
// ============================================================================

interface NodeRowProps {
  node: SceneGraphNode;
  depth: number;
  visible: boolean;
  isSelected: boolean;
  /** If undefined, the row has no chevron (it's a leaf). */
  expandable?: { open: boolean; onToggle: () => void };
  onSelect: () => void;
  onToggleVisibility: () => void;
}

const NodeRow: FC<NodeRowProps> = ({
  node,
  depth,
  visible,
  isSelected,
  expandable,
  onSelect,
  onToggleVisibility,
}) => {
  const [hovered, setHovered] = useState(false);
  const icon = getIcon(node.type);

  return (
    <Box
      component="div"
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '3px 8px',
        paddingLeft: 8 + depth * 14,
        width: '100%',
        borderRadius: 3,
        cursor: 'pointer',
        background: isSelected
          ? 'var(--mantine-primary-color-light)'
          : hovered
            ? 'var(--mantine-color-default-hover)'
            : 'transparent',
        color: isSelected
          ? 'var(--mantine-primary-color-filled)'
          : visible
            ? undefined
            : 'var(--mantine-color-dimmed)',
      }}
    >
      {/* Chevron slot — clickable if expandable, empty spacer otherwise */}
      {expandable ? (
        <Box
          component="span"
          onClick={e => {
            e.stopPropagation();
            expandable.onToggle();
          }}
          style={{ display: 'inline-flex', cursor: 'pointer', alignItems: 'center' }}
        >
          <Chevron open={expandable.open} />
        </Box>
      ) : (
        <Box component="span" style={{ width: 10, flexShrink: 0 }} />
      )}

      {/* Eye toggle */}
      <Box
        component="span"
        onClick={e => {
          e.stopPropagation();
          onToggleVisibility();
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: 1,
          cursor: 'pointer',
          color: visible ? 'var(--mantine-primary-color-filled)' : 'var(--mantine-color-dimmed)',
          flexShrink: 0,
        }}
      >
        {visible ? <EyeOpen /> : <EyeClosed />}
      </Box>

      <Text span size="xs" style={{ flexShrink: 0 }}>
        {icon}
      </Text>

      <Text
        size="xs"
        lineClamp={1}
        style={{ flex: 1, minWidth: 0 }}
        c={!visible && !isSelected ? 'dimmed' : undefined}
      >
        {node.name || node.type}
      </Text>
    </Box>
  );
};

// ============================================================================
// Recursive tree node — renders a subtree of the live scene
// ============================================================================

interface TreeNodeProps {
  node: SceneGraphNode;
  depth: number;
  selectedUuid: string | null;
  getVisible: (n: SceneGraphNode) => boolean;
  onSelect: (uuid: string | null) => void;
  onToggleVisibility: (n: SceneGraphNode) => void;
}

const TreeNode: FC<TreeNodeProps> = ({
  node,
  depth,
  selectedUuid,
  getVisible,
  onSelect,
  onToggleVisibility,
}) => {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children.length > 0;
  const isSelected = selectedUuid === node.uuid;

  return (
    <>
      <NodeRow
        node={node}
        depth={depth}
        visible={getVisible(node)}
        isSelected={isSelected}
        expandable={hasChildren ? { open, onToggle: () => setOpen(o => !o) } : undefined}
        onSelect={() => onSelect(isSelected ? null : node.uuid)}
        onToggleVisibility={() => onToggleVisibility(node)}
      />
      {hasChildren && (
        <Collapse expanded={open}>
          {node.children.map(child => (
            <TreeNode
              key={child.uuid}
              node={child}
              depth={depth + 1}
              selectedUuid={selectedUuid}
              getVisible={getVisible}
              onSelect={onSelect}
              onToggleVisibility={onToggleVisibility}
            />
          ))}
        </Collapse>
      )}
    </>
  );
};

// ============================================================================
// Category section — a collapsible header containing a flat list of nodes
// (used for Lighting and Cameras, which are pulled out by type)
// ============================================================================

interface CategorySectionProps {
  label: string;
  nodes: SceneGraphNode[];
  selectedUuid: string | null;
  getVisible: (n: SceneGraphNode) => boolean;
  onSelect: (uuid: string | null) => void;
  onToggleVisibility: (n: SceneGraphNode) => void;
  addableSchemas?: SceneElementSchema[];
  onAddNode?: (schemaType: string, label: string) => void;
}

const CategorySection: FC<CategorySectionProps> = ({
  label,
  nodes,
  selectedUuid,
  getVisible,
  onSelect,
  onToggleVisibility,
  addableSchemas,
  onAddNode,
}) => {
  const [open, setOpen] = useState(true);

  return (
    <Box>
      <UnstyledButton
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '4px 8px',
          width: '100%',
          borderRadius: 3,
          cursor: 'pointer',
          fontSize: 11,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          fontWeight: 600,
          color: 'var(--mantine-color-dimmed)',
        }}
      >
        <Chevron open={open} />
        <Text span size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.06em' }}>
          {label}
        </Text>
        <Text span size="xs" c="dimmed" style={{ marginLeft: 4 }}>
          ({nodes.length})
        </Text>
      </UnstyledButton>

      <Collapse expanded={open}>
        {nodes.map(node => {
          const isSelected = selectedUuid === node.uuid;
          return (
            <NodeRow
              key={node.uuid}
              node={node}
              depth={1}
              visible={getVisible(node)}
              isSelected={isSelected}
              onSelect={() => onSelect(isSelected ? null : node.uuid)}
              onToggleVisibility={() => onToggleVisibility(node)}
            />
          );
        })}

        {addableSchemas && addableSchemas.length > 0 && onAddNode && (
          <Box style={{ padding: '2px 8px 2px 20px' }}>
            <Menu shadow="md" width={180}>
              <Menu.Target>
                <UnstyledButton
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 4px',
                    width: '100%',
                    borderRadius: 3,
                    cursor: 'pointer',
                    fontSize: 11,
                    color: 'var(--mantine-color-dimmed)',
                  }}
                >
                  <Text span size="xs" c="dimmed">
                    + Add
                  </Text>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                {addableSchemas.map(s => (
                  <Menu.Item key={s.type} onClick={() => onAddNode(s.type, s.label)}>
                    {s.icon} {s.label}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          </Box>
        )}
      </Collapse>
    </Box>
  );
};

// ============================================================================
// Scene section — collapsible header wrapping the recursive tree
// ============================================================================

interface SceneSectionProps {
  root: SceneGraphNode;
  selectedUuid: string | null;
  getVisible: (n: SceneGraphNode) => boolean;
  onSelect: (uuid: string | null) => void;
  onToggleVisibility: (n: SceneGraphNode) => void;
}

const SceneSection: FC<SceneSectionProps> = ({
  root,
  selectedUuid,
  getVisible,
  onSelect,
  onToggleVisibility,
}) => {
  const [open, setOpen] = useState(true);

  return (
    <Box>
      <UnstyledButton
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '4px 8px',
          width: '100%',
          borderRadius: 3,
          cursor: 'pointer',
          fontSize: 11,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          fontWeight: 600,
          color: 'var(--mantine-color-dimmed)',
        }}
      >
        <Chevron open={open} />
        <Text span size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.06em' }}>
          Scene
        </Text>
        <Text span size="xs" c="dimmed" style={{ marginLeft: 4 }}>
          ({root.children.length})
        </Text>
      </UnstyledButton>

      <Collapse expanded={open}>
        {root.children.map(child => (
          <TreeNode
            key={child.uuid}
            node={child}
            depth={1}
            selectedUuid={selectedUuid}
            getVisible={getVisible}
            onSelect={onSelect}
            onToggleVisibility={onToggleVisibility}
          />
        ))}
      </Collapse>
    </Box>
  );
};

// ============================================================================
// Root component
// ============================================================================

interface SceneGraphTreeProps {
  /** Optional external selected uuid — if not provided, reads from store */
  selectedObjectUuid?: string | null;
  /** Optional external on select — if not provided, writes to store */
  onSelectObject?: (uuid: string | null) => void;
}

export const SceneGraphTree: FC<SceneGraphTreeProps> = ({
  selectedObjectUuid: externalSelectedUuid,
  onSelectObject: externalOnSelect,
}) => {
  const tree = useCitiesStore(s => s.sceneGraphTree);
  const storeSelectedUuid = useCitiesStore(s => s.selectedObjectUuid);
  const setStoreSelectedUuid = useCitiesStore(s => s.setSelectedObjectUuid);
  const addSceneNode = useCitiesStore(s => s.addSceneNode);

  const handleAddNode = useCallback(
    (schemaType: string, label: string) => {
      addSceneNode(schemaType, label);
    },
    [addSceneNode],
  );

  const lightSchemas = useMemo(
    () => getSchemasByCategory('light').filter(s => !!s.toThreeJsObjects),
    [],
  );
  const meshSchemas = useMemo(
    () => getSchemasByCategory('mesh').filter(s => !!s.toThreeJsObjects),
    [],
  );

  const selectedUuid = externalSelectedUuid ?? storeSelectedUuid;

  // Property groups state
  const [propOpen, setPropOpen] = useState(true);
  const selectedPropertyGroup = useCitiesStore(s => s.selectedPropertyGroup);
  const setStoreSelectedPropertyGroup = useCitiesStore(s => s.setSelectedPropertyGroup);

  // Bump to force re-render after mutating obj.visible directly
  const [, setRenderVersion] = useState(0);

  const handleSelect = useCallback(
    (uuid: string | null) => {
      // Clear property group selection when clicking a scene object
      setStoreSelectedPropertyGroup(null);
      if (externalOnSelect) {
        externalOnSelect(uuid);
      } else {
        setStoreSelectedUuid(uuid);
      }
    },
    [externalOnSelect, setStoreSelectedUuid, setStoreSelectedPropertyGroup],
  );

  // Read objectMap imperatively (not via hook selector) so we can mutate the
  // referenced THREE.Object3D's `visible` without tripping the "don't modify
  // hook-returned values" lint. The map only stores refs — mutating the
  // referenced object is safe.
  const handleToggleVisibility = useCallback((node: SceneGraphNode) => {
    const map = useCitiesStore.getState().sceneObjectMap as Record<string, { visible: boolean }>;
    const obj = map[node.uuid];
    if (obj) {
      obj.visible = !obj.visible;
      setRenderVersion(v => v + 1);
    }
  }, []);

  // Live visibility: read the Three.js object's current value (reflects toggles
  // since last snapshot); fall back to the snapshot node's value.
  const getVisible = useCallback((node: SceneGraphNode): boolean => {
    const map = useCitiesStore.getState().sceneObjectMap as Record<string, { visible: boolean }>;
    return map[node.uuid]?.visible ?? node.visible;
  }, []);

  // Pull lights and cameras out of the tree into their own sections so the user
  // can find them quickly regardless of where R3F parents them.
  const { lights, cameras } = useMemo(() => {
    if (!tree) return { lights: [], cameras: [] };
    return {
      lights: collect(tree, n => isLight(n.type)),
      cameras: collect(tree, n => isCamera(n.type)),
    };
  }, [tree]);

  if (!tree) {
    return (
      <Box p="sm">
        <Text size="sm" c="dimmed" ta="center" fs="italic">
          No scene graph available
        </Text>
        <Text size="xs" c="dimmed" ta="center">
          Open the Three.js 3D view to populate the scene graph.
        </Text>
      </Box>
    );
  }

  return (
    <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Text
        size="xs"
        fw={600}
        tt="uppercase"
        c="dimmed"
        style={{ letterSpacing: '0.06em', padding: '4px 0 8px' }}
      >
        Scene Outliner
      </Text>

      <Box style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        <CategorySection
          label="Lighting"
          nodes={lights}
          selectedUuid={selectedUuid}
          getVisible={getVisible}
          onSelect={handleSelect}
          onToggleVisibility={handleToggleVisibility}
          addableSchemas={lightSchemas}
          onAddNode={handleAddNode}
        />

        {cameras.length > 0 && (
          <CategorySection
            label="Cameras"
            nodes={cameras}
            selectedUuid={selectedUuid}
            getVisible={getVisible}
            onSelect={handleSelect}
            onToggleVisibility={handleToggleVisibility}
          />
        )}

        <CategorySection
          label="Meshes"
          nodes={[]}
          selectedUuid={selectedUuid}
          getVisible={getVisible}
          onSelect={handleSelect}
          onToggleVisibility={handleToggleVisibility}
          addableSchemas={meshSchemas}
          onAddNode={handleAddNode}
        />

        <SceneSection
          root={tree}
          selectedUuid={selectedUuid}
          getVisible={getVisible}
          onSelect={handleSelect}
          onToggleVisibility={handleToggleVisibility}
        />

        {/* City — editable property groups for mesh elements */}
        <Box mt={8}>
          <UnstyledButton
            onClick={() => setPropOpen(o => !o)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 8px',
              width: '100%',
              borderRadius: 3,
              cursor: 'pointer',
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              fontWeight: 600,
              color: 'var(--mantine-color-dimmed)',
            }}
          >
            <Chevron open={propOpen} />
            <Text span size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.06em' }}>
              City
            </Text>
          </UnstyledButton>

          <Collapse expanded={propOpen}>
            {PROPERTY_GROUPS.map(group => {
              const isSelected = selectedPropertyGroup === group.name;
              const icon = group.icon;
              return (
                <Box
                  key={group.name}
                  component="div"
                  onClick={() => {
                    setStoreSelectedPropertyGroup(isSelected ? null : group.name);
                    if (externalOnSelect) externalOnSelect(null);
                    else setStoreSelectedUuid(null);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '3px 8px 3px 20px',
                    width: '100%',
                    borderRadius: 3,
                    cursor: 'pointer',
                    background: isSelected
                      ? 'var(--mantine-primary-color-light)'
                      : 'transparent',
                    color: isSelected
                      ? 'var(--mantine-primary-color-filled)'
                      : undefined,
                  }}
                >
                  <Text span size="xs" style={{ flexShrink: 0 }}>
                    {icon}
                  </Text>
                  <Text
                    size="xs"
                    lineClamp={1}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    {group.label}
                  </Text>
                </Box>
              );
            })}
          </Collapse>
        </Box>
      </Box>
    </Box>
  );
};
