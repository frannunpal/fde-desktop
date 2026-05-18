/**
 * SceneOutliner — Blender-style scene hierarchy tree
 *
 * Renders scene graph nodes from the Zustand store into categorized
 * collapsible groups. Each node shows:
 *  - Eye toggle (enabled/disabled)
 *  - Icon (from SCENE_ELEMENT_SCHEMAS)
 *  - Label
 *  - Remove button (on hover)
 *
 * Each category has a "+ Add" button to create new nodes.
 */

import { type FC, useState, useMemo, useEffect } from 'react';
import { Box, Text, Collapse, UnstyledButton, Menu } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { SCENE_ELEMENT_SCHEMAS, getSchemasByCategory } from '../../SceneGraph/sceneElementSchemas';
import type { SceneElementSchema } from '../../SceneGraph/sceneElementSchemas';
import { GeoJsonLayer, SolidPolygonLayer } from '@deck.gl/layers';
import { buildSceneGraphPipeline } from '../../SceneGraph/buildSceneGraphPipeline';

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

const Chevron = ({ open }: { open: boolean }) => (
  <svg
    width={10}
    height={10}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

// ============================================================================
// Category configuration
// ============================================================================

interface CategoryDef {
  id: string;
  label: string;
  categories: SceneElementSchema['category'][];
  /** Hide the "+ Add" button for preset-only categories */
  hideAddButton?: boolean;
}

const CATEGORIES: CategoryDef[] = [
  { id: 'environment', label: 'Environment', categories: ['environment'], hideAddButton: true },
  { id: 'city', label: 'City', categories: ['mesh'], hideAddButton: true },
  { id: 'lighting', label: 'Lighting', categories: ['light'] },
  { id: 'camera', label: 'Camera', categories: ['camera'] },
  { id: 'effects', label: 'Effects', categories: ['effect'] },
  { id: 'custom', label: 'Custom', categories: ['custom'] },
];

// ============================================================================
// SceneOutliner Props
// ============================================================================

interface SceneOutlinerProps {
  onSelectNode?: (nodeId: string | null) => void;
  selectedNodeId?: string | null;
  /** Tool selection (e.g. 'settings') — overrides node selection when active */
  selectedTool?: string | null;
  onSelectTool?: (tool: string | null) => void;
}

// ============================================================================
// Category Group
// ============================================================================

interface CategoryGroupProps {
  category: CategoryDef;
  nodes: ReturnType<typeof useCitiesStore.getState>['sceneNodes'];
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
  addSceneNode: (schemaType: string, label?: string) => void;
  removeSceneNode: (id: string) => void;
  toggleNode: (id: string) => void;
  moveNode: (id: string, toIndex: number) => void;
  resetNodeValues: (id: string) => void;
}

const CategoryGroup: FC<CategoryGroupProps> = ({
  category,
  nodes,
  selectedNodeId,
  onSelectNode,
  addSceneNode,
  removeSceneNode,
  toggleNode,
  moveNode,
  resetNodeValues,
}) => {
  const [open, setOpen] = useState(true);

  // Schemas available for this category
  const availableTypes = useMemo(() => getSchemasByCategory(category.categories[0]), [category]);

  // Filter sceneNodes that belong to this category
  const categoryNodes = useMemo(
    () =>
      nodes.filter(n => {
        const schema = SCENE_ELEMENT_SCHEMAS[n.schemaType];
        return schema && category.categories.includes(schema.category);
      }),
    [nodes, category],
  );

  // Universe index for categoryNodes to know the actual position in the full sceneNodes array
  const nodeIndices = useMemo(() => {
    const indices: Record<string, number> = {};
    for (let i = 0; i < nodes.length; i++) {
      const schema = SCENE_ELEMENT_SCHEMAS[nodes[i].schemaType];
      if (schema && category.categories.includes(schema.category)) {
        indices[nodes[i].id] = i;
      }
    }
    return indices;
  }, [nodes, category]);

  return (
    <Box>
      {/* Category header */}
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
          {category.label}
        </Text>
        <Text span size="xs" c="dimmed" style={{ marginLeft: 4 }}>
          ({categoryNodes.length})
        </Text>
      </UnstyledButton>

      <Collapse expanded={open}>
        {/* Nodes */}
        {categoryNodes.map(node => {
          const schema = SCENE_ELEMENT_SCHEMAS[node.schemaType];
          const isSelected = selectedNodeId === node.id;
          const idx = nodeIndices[node.id];

          return (
            <NodeRow
              key={node.id}
              node={node}
              icon={schema?.icon ?? '❓'}
              isSelected={isSelected}
              onSelect={() => onSelectNode?.(node.id)}
              onToggle={() => toggleNode(node.id)}
              onRemove={() => removeSceneNode(node.id)}
              onReset={() => resetNodeValues(node.id)}
              onMoveUp={idx > 0 ? () => moveNode(node.id, idx - 1) : undefined}
              onMoveDown={idx < nodes.length - 1 ? () => moveNode(node.id, idx + 1) : undefined}
            />
          );
        })}

        {/* Add button — hidden for preset-only categories */}
        {!category.hideAddButton && availableTypes.length > 0 && (
          <Box style={{ padding: '2px 8px' }}>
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
                {availableTypes.map(s => (
                  <Menu.Item key={s.type} onClick={() => addSceneNode(s.type, s.label)}>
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
// Individual Node Row
// ============================================================================

interface NodeRowProps {
  node: ReturnType<typeof useCitiesStore.getState>['sceneNodes'][number];
  icon: string;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: () => void;
  onRemove: () => void;
  onReset: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

const NodeRow: FC<NodeRowProps> = ({
  node,
  icon,
  isSelected,
  onSelect,
  onToggle,
  onRemove,
  onReset,
  onMoveUp,
  onMoveDown,
}) => {
  const [hovered, setHovered] = useState(false);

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
        padding: '3px 8px 3px 20px',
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
          : node.enabled
            ? undefined
            : 'var(--mantine-color-dimmed)',
      }}
    >
      {/* Eye toggle — span, not button, to avoid nested buttons */}
      <Box
        component="span"
        onClick={e => {
          e.stopPropagation();
          onToggle();
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: 1,
          cursor: 'pointer',
          color: node.enabled
            ? 'var(--mantine-primary-color-filled)'
            : 'var(--mantine-color-dimmed)',
          flexShrink: 0,
        }}
      >
        {node.enabled ? <EyeOpen /> : <EyeClosed />}
      </Box>

      {/* Reset to defaults button — always visible */}
      <Box
        component="span"
        onClick={e => {
          e.stopPropagation();
          onReset();
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: 1,
          cursor: 'pointer',
          color: 'var(--mantine-color-dimmed)',
          flexShrink: 0,
          fontSize: 11,
          padding: '0 2px',
        }}
        title="Reset to defaults"
      >
        ↩
      </Box>

      {/* Icon */}
      <Text span size="xs" style={{ flexShrink: 0 }}>
        {icon}
      </Text>

      {/* Label */}
      <Text
        size="xs"
        lineClamp={1}
        style={{ flex: 1, minWidth: 0 }}
        c={!node.enabled && !isSelected ? 'dimmed' : undefined}
      >
        {node.label}
      </Text>

      {/* Hover actions — span to avoid nested buttons */}
      {hovered && (
        <Box component="span" style={{ display: 'inline-flex', gap: 2, flexShrink: 0 }}>
          {onMoveUp && (
            <Box
              component="span"
              style={{ cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
              onClick={e => {
                e.stopPropagation();
                onMoveUp();
              }}
              title="Move up"
            >
              ↑
            </Box>
          )}
          {onMoveDown && (
            <Box
              component="span"
              style={{ cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
              onClick={e => {
                e.stopPropagation();
                onMoveDown();
              }}
              title="Move down"
            >
              ↓
            </Box>
          )}

          {/* Remove button — hidden for locked nodes */}
          {!node.locked && (
            <Box
              component="span"
              style={{ cursor: 'pointer', fontSize: 12, padding: '0 2px', color: 'red' }}
              onClick={e => {
                e.stopPropagation();
                onRemove();
              }}
              title="Remove"
            >
              🗑️
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};

// ============================================================================
// Active Deck.gl Layers Section
// ============================================================================

interface LayersSectionProps {
  sceneNodes: ReturnType<typeof useCitiesStore.getState>['sceneNodes'];
}

const LayersSection: FC<LayersSectionProps> = ({ sceneNodes }) => {
  const [open, setOpen] = useState(true);

  const pipeline = useMemo(
    () => buildSceneGraphPipeline(sceneNodes, { center: [0, 0], zoom: 14 }),
    [sceneNodes],
  );

  const layers = pipeline.layers;
  const lightCount = pipeline.lightingEffect
    ? Object.keys((pipeline.lightingEffect as any).props ?? {}).length
    : 0;
  const mapboxCount = pipeline.mapboxEffects.size;
  const cssCount = pipeline.cssEffects.length;

  // Group layers by type
  const geoJsonLayers = layers.filter(l => l instanceof GeoJsonLayer);
  const solidPolygonLayers = layers.filter(l => l instanceof SolidPolygonLayer);
  const otherLayers = layers.filter(
    l =>
      !(l instanceof GeoJsonLayer) &&
      !(l instanceof SolidPolygonLayer) &&
      !l.constructor.name.includes('Lighting'),
  );

  return (
    <Box mt={8}>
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
          Layers
        </Text>
        <Text span size="xs" c="dimmed" style={{ marginLeft: 4 }}>
          ({layers.length + (lightCount > 0 ? 1 : 0)})
        </Text>
      </UnstyledButton>

      <Collapse expanded={open}>
        {/* Lighting */}
        {lightCount > 0 && (
          <LayerRow label="LightingEffect" type="lights" detail={`${lightCount} light(s)`} />
        )}

        {/* SolidPolygonLayers (buildings) */}
        {solidPolygonLayers.map((layer, i) => (
          <LayerRow
            key={layer.id}
            label={`Building: ${layer.id}`}
            type={layer.constructor.name}
            detail={`#${i}`}
          />
        ))}

        {/* GeoJsonLayers (roads, parks, river, sea) */}
        {geoJsonLayers.map((layer, i) => (
          <LayerRow
            key={layer.id}
            label={layer.id.split('-').slice(0, -1).join('-') || layer.id}
            type={layer.constructor.name}
            detail={`#${i}`}
          />
        ))}

        {/* Other layers */}
        {otherLayers.map((layer, i) => (
          <LayerRow
            key={layer.id}
            label={layer.id}
            type={layer.constructor.name}
            detail={`#${i}`}
          />
        ))}

        {/* Mapbox effects */}
        {mapboxCount > 0 && (
          <LayerRow label="Mapbox Effects" type="native" detail={`${mapboxCount} active`} />
        )}

        {/* CSS effects */}
        {cssCount > 0 && (
          <LayerRow
            label="CSS Effects"
            type="overlay"
            detail={pipeline.cssEffects.map(fx => fx.key).join(', ')}
          />
        )}

        {layers.length === 0 && lightCount === 0 && mapboxCount === 0 && cssCount === 0 && (
          <Text size="xs" c="dimmed" style={{ padding: '4px 8px 4px 24px', fontStyle: 'italic' }}>
            No active layers or effects
          </Text>
        )}
      </Collapse>
    </Box>
  );
};

interface LayerRowProps {
  label: string;
  type: string;
  detail?: string;
}

const LayerRow: FC<LayerRowProps> = ({ label, type, detail }) => (
  <Box
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      padding: '2px 8px 2px 24px',
      fontSize: 11,
    }}
  >
    <Text
      size="xs"
      style={{ flex: 1, minWidth: 0, fontFamily: 'monospace', fontSize: 10 }}
      lineClamp={1}
    >
      {label}
    </Text>
    <Text size="xs" c="dimmed" style={{ flexShrink: 0, fontSize: 9 }}>
      {type}
    </Text>
    {detail && (
      <Text size="xs" c="dimmed" style={{ flexShrink: 0, fontSize: 9 }}>
        {detail}
      </Text>
    )}
  </Box>
);

// ============================================================================
// SceneOutliner — root component
// ============================================================================

export const SceneOutliner: FC<SceneOutlinerProps> = ({
  onSelectNode,
  selectedNodeId,
  selectedTool,
  onSelectTool,
}) => {
  const sceneNodes = useCitiesStore(s => s.sceneNodes);
  const addSceneNode = useCitiesStore(s => s.addSceneNode);
  const removeSceneNode = useCitiesStore(s => s.removeSceneNode);
  const toggleNode = useCitiesStore(s => s.toggleNode);
  const moveNode = useCitiesStore(s => s.moveNode);
  const resetNodeValues = useCitiesStore(s => s.resetNodeValues);
  const createDefaultScene = useCitiesStore(s => s.createDefaultScene);

  // Auto-initialize default scene on first mount when scene is empty
  useEffect(() => {
    if (sceneNodes.length === 0) {
      createDefaultScene();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

      {/* Settings tool button — always first */}
      <UnstyledButton
        onClick={() => {
          onSelectTool?.(selectedTool === 'settings' ? null : 'settings');
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 8px',
          width: '100%',
          borderRadius: 3,
          cursor: 'pointer',
          background:
            selectedTool === 'settings' ? 'var(--mantine-primary-color-light)' : 'transparent',
          color:
            selectedTool === 'settings'
              ? 'var(--mantine-primary-color-filled)'
              : 'var(--mantine-color-dimmed)',
          fontWeight: 500,
          fontSize: 12,
        }}
      >
        <Text span size="sm" style={{ fontSize: 14 }}>
          ⚙️
        </Text>
        <Text size="xs">Settings</Text>
      </UnstyledButton>

      {/* Separator */}
      <Box
        style={{
          height: 1,
          margin: '4px 8px',
          background: 'var(--cities-border, var(--mantine-color-default-border))',
        }}
      />

      <Box style={{ flex: 1, overflow: 'auto' }}>
        {CATEGORIES.map(cat => (
          <CategoryGroup
            key={cat.id}
            category={cat}
            nodes={sceneNodes}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
            addSceneNode={addSceneNode}
            removeSceneNode={removeSceneNode}
            toggleNode={toggleNode}
            moveNode={moveNode}
            resetNodeValues={resetNodeValues}
          />
        ))}

        {sceneNodes.length === 0 && (
          <Text size="xs" c="dimmed" style={{ padding: '12px 8px', textAlign: 'center' }}>
            No scene nodes yet. Add elements from the categories above, or run the default scene.
          </Text>
        )}

        {/* Active deck.gl Layers */}
        {sceneNodes.length > 0 && <LayersSection sceneNodes={sceneNodes} />}
      </Box>
    </Box>
  );
};
