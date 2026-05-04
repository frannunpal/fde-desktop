/**
 * SceneDebuggerPanel — Blender-style inline scene inspector
 *
 * Exports:
 *  - HierarchyPanel   — left column: tree + search + bbox/wire toggles + stats
 *  - PropertiesPanel  — right column: transform + material inspector (selected node)
 *  - SceneDebuggerPanel — legacy composed view (both stacked)
 *  - StatsBar         — fps · tris · calls bar
 */

import { type FC, useMemo, useCallback, useRef, useState } from 'react';
import { ScrollArea, TextInput, Button, Text, Group, Tooltip } from '@mantine/core';
import {
  FaCube,
  FaFolder,
  FaFolderOpen,
  FaLightbulb,
  FaCamera,
  FaCircle,
  FaEye,
  FaEyeSlash,
  FaChevronRight,
  FaChevronDown,
} from 'react-icons/fa';
import { useSceneDebugStore, getFilteredRootNodeIds, type SceneTreeNode } from './sceneDebugStore';
import { useCitiesStore } from '../../../../Infrastructure/Stores/citiesStore';
import { flyCameraTo } from '../../../Hooks/useCameraControls';
import { Box3, Vector3 } from 'three';
import styles from './SceneInspector.module.css';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getSceneObject(id: string): any | null {
  const scene = (window as any).__debugScene;
  if (!scene) return null;
  return scene.getObjectByProperty('uuid', id) ?? null;
}

function getTypeIcon(type: string) {
  if (type === 'Mesh') return <FaCube size={10} />;
  if (type === 'Group') return <FaFolder size={10} />;
  if (type.includes('Light')) return <FaLightbulb size={10} />;
  if (type.includes('Camera')) return <FaCamera size={10} />;
  return <FaCircle size={8} />;
}

// ---------------------------------------------------------------------------
// NumberInput (compact, inline)
// ---------------------------------------------------------------------------

interface NumInputProps {
  value: number;
  onChange: (v: number) => void;
  step?: number;
}

const NumInput: FC<NumInputProps> = ({ value, onChange, step = 0.01 }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <input
      ref={ref}
      type="number"
      className={styles.numInput}
      defaultValue={value.toFixed(3)}
      step={step}
      onBlur={e => {
        const v = parseFloat(e.currentTarget.value);
        if (!isNaN(v)) onChange(v);
      }}
      onKeyDown={e => {
        if (e.key === 'Enter') ref.current?.blur();
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// TransformEditor
// ---------------------------------------------------------------------------

interface TransformEditorProps {
  node: SceneTreeNode;
}

const AXIS_COLORS = { x: '#e05252', y: '#52b052', z: '#5252e0' };

const TransformEditor: FC<TransformEditorProps> = ({ node }) => {
  const [open, setOpen] = useState(true);

  const applyTransform = useCallback(
    (prop: 'position' | 'rotation' | 'scale', axis: 'x' | 'y' | 'z', value: number) => {
      const obj = getSceneObject(node.id);
      if (!obj) return;
      obj[prop][axis] = value;
    },
    [node.id],
  );

  const rows: Array<{ label: string; prop: 'position' | 'rotation' | 'scale'; step: number }> = [
    { label: 'Position', prop: 'position', step: 0.1 },
    { label: 'Rotation', prop: 'rotation', step: 0.01 },
    { label: 'Scale', prop: 'scale', step: 0.01 },
  ];

  return (
    <>
      <div className={styles.sectionHeader} onClick={() => setOpen(o => !o)}>
        <span className={styles.groupChevron}>{open ? <FaChevronDown /> : <FaChevronRight />}</span>
        Transform
      </div>
      {open && (
        <div className={styles.sectionBody}>
          <div className={styles.propAxisHeader}>
            <span />
            {(['X', 'Y', 'Z'] as const).map(ax => (
              <span
                key={ax}
                className={styles.axisLabel}
                style={{ color: AXIS_COLORS[ax.toLowerCase() as 'x' | 'y' | 'z'] }}
              >
                {ax}
              </span>
            ))}
          </div>
          {rows.map(({ label, prop, step }) => (
            <div key={prop} className={styles.propAxisRow}>
              <span className={styles.propLabel}>{label}</span>
              {(['x', 'y', 'z'] as const).map(axis => (
                <NumInput
                  key={axis}
                  value={node[prop][axis]}
                  step={step}
                  onChange={v => applyTransform(prop, axis, v)}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// MaterialEditor
// ---------------------------------------------------------------------------

interface MaterialEditorProps {
  node: SceneTreeNode;
}

const MaterialEditor: FC<MaterialEditorProps> = ({ node }) => {
  const [open, setOpen] = useState(true);
  const { material } = node;

  // Define ALL hooks BEFORE any conditional returns (React Hooks Rules)
  const applyMaterial = useCallback(
    (prop: string, value: number | string | boolean) => {
      const obj = getSceneObject(node.id);
      if (!obj?.material) return;
      (obj.material as any)[prop] = value;
      obj.material.needsUpdate = true;
    },
    [node.id],
  );

  // Early return AFTER all hooks are defined
  if (!material) return null;

  return (
    <>
      <div className={styles.sectionHeader} onClick={() => setOpen(o => !o)}>
        <span className={styles.groupChevron}>{open ? <FaChevronDown /> : <FaChevronRight />}</span>
        Material
      </div>
      {open && (
        <div className={styles.sectionBody}>
          {/* Color */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0' }}>
            <span className={styles.propLabel} style={{ width: 56 }}>
              Color
            </span>
            <input
              type="color"
              defaultValue={material.color}
              style={{
                width: 28,
                height: 20,
                cursor: 'pointer',
                border: 'none',
                background: 'none',
                padding: 0,
                borderRadius: 3,
              }}
              onInput={e => {
                const obj = getSceneObject(node.id);
                if (obj?.material?.color) obj.material.color.set(e.currentTarget.value);
              }}
            />
            <span style={{ fontSize: 10, opacity: 0.4 }}>{material.color}</span>
          </div>

          {[
            { label: 'Roughness', prop: 'roughness', value: material.roughness },
            { label: 'Metalness', prop: 'metalness', value: material.metalness },
            { label: 'Opacity', prop: 'opacity', value: material.opacity },
          ].map(({ label, prop, value }) => (
            <div key={prop} className={styles.propRow}>
              <span className={styles.propLabel}>{label}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                defaultValue={value}
                style={{ width: '100%' }}
                onInput={e => applyMaterial(prop, parseFloat(e.currentTarget.value))}
              />
              <span style={{ fontSize: 10, opacity: 0.5, textAlign: 'right' }}>
                {value.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// InfoSection
// ---------------------------------------------------------------------------

const InfoSection: FC<{ node: SceneTreeNode }> = ({ node }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={styles.sectionHeader} onClick={() => setOpen(o => !o)}>
        <span className={styles.groupChevron}>{open ? <FaChevronDown /> : <FaChevronRight />}</span>
        Info
      </div>
      {open && (
        <div className={styles.sectionBody}>
          <div className={styles.infoRow}>
            <span className={styles.infoKey}>Visible</span>
            <span
              className={styles.infoValue}
              style={{ color: node.visible ? '#52b052' : '#e05252' }}
            >
              {node.visible ? 'Yes' : 'No'}
            </span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoKey}>Children</span>
            <span className={styles.infoValue}>{node.childIds.length}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.infoKey}>UUID</span>
            <span className={styles.infoValue} style={{ fontSize: 9, opacity: 0.5 }}>
              {node.id.slice(0, 12)}…
            </span>
          </div>
        </div>
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// StatsBar
// ---------------------------------------------------------------------------

export const StatsBar: FC = () => {
  const stats = useSceneDebugStore(s => s.stats);
  return (
    <div className={styles.statsBar}>
      <span style={{ color: stats.fps < 30 ? '#e05252' : stats.fps < 50 ? '#e0a052' : '#52b052' }}>
        {stats.fps} fps
      </span>
      <span>{(stats.triangles / 1000).toFixed(1)}k tris</span>
      <span>{stats.calls} calls</span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// TreeNode
// ---------------------------------------------------------------------------

interface TreeNodeProps {
  node: SceneTreeNode;
  depth: number;
}

const TreeNode: FC<TreeNodeProps> = ({ node, depth }) => {
  const sceneTree = useSceneDebugStore(s => s.sceneTree);
  const selectedObjectId = useSceneDebugStore(s => s.selectedObjectId);
  const expandedNodeIds = useSceneDebugStore(s => s.expandedNodeIds);
  const selectObject = useSceneDebugStore(s => s.selectObject);
  const toggleNodeExpanded = useSceneDebugStore(s => s.toggleNodeExpanded);
  const setNodeVisible = useSceneDebugStore(s => s.setNodeVisible);

  const isSelected = selectedObjectId === node.id;
  const isExpanded = expandedNodeIds.has(node.id);
  const hasChildren = node.childIds.length > 0;

  const toggleVisibility = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const obj = getSceneObject(node.id);
      if (!obj) return;
      obj.visible = !obj.visible;
      setNodeVisible(node.id, obj.visible);
    },
    [node.id, setNodeVisible],
  );

  // Double-click: fly camera to object
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const obj = getSceneObject(node.id);
      if (!obj) return;

      // Get world position from bounding box center
      const box = new Box3().setFromObject(obj);
      const center = box.getCenter(new Vector3());
      const pos = { x: center.x, y: center.y, z: center.z };

      // Fly to object (600ms ease-out cubic with smooth camera movement)
      flyCameraTo(pos, 600);
    },
    [node.id],
  );

  const childNodes = useMemo(() => {
    if (!isExpanded || !hasChildren) return null;
    return node.childIds.map(childId => {
      const child = sceneTree[childId];
      if (!child) return null;
      return <TreeNode key={childId} node={child} depth={depth + 1} />;
    });
  }, [isExpanded, hasChildren, node.childIds, sceneTree, depth]);

  return (
    <>
      <div
        className={`${styles.treeNode} ${isSelected ? styles.treeNodeSelected : ''}`}
        style={{ paddingLeft: 8 + depth * 14 }}
        onClick={() => selectObject(node.id)}
        onDoubleClick={handleDoubleClick}
      >
        {/* Expand/collapse */}
        {hasChildren ? (
          <button
            className={styles.treeExpanderBtn}
            onClick={e => {
              e.stopPropagation();
              toggleNodeExpanded(node.id);
            }}
          >
            {isExpanded ? <FaChevronDown size={8} /> : <FaChevronRight size={8} />}
          </button>
        ) : (
          <span className={styles.treeExpander} />
        )}

        {/* Visibility toggle */}
        <button
          className={styles.treeVisBtn}
          title={node.visible ? 'Hide' : 'Show'}
          onClick={toggleVisibility}
          style={{ opacity: node.visible ? 0.6 : 0.25 }}
        >
          {node.visible ? <FaEye size={9} /> : <FaEyeSlash size={9} />}
        </button>

        {/* Type icon */}
        <span className={styles.treeTypeIcon}>
          {node.type === 'Group' && isExpanded ? (
            <FaFolderOpen size={10} />
          ) : (
            getTypeIcon(node.type)
          )}
        </span>

        {/* Name */}
        <span className={styles.treeName}>{node.name || node.type}</span>

        {/* Type label */}
        <span className={styles.treeType}>{node.type}</span>
      </div>
      {childNodes}
    </>
  );
};

// ---------------------------------------------------------------------------
// HierarchyPanel — left column
// ---------------------------------------------------------------------------

export const HierarchyPanel: FC = () => {
  const sceneTree = useSceneDebugStore(s => s.sceneTree);
  const rootNodeIds = useSceneDebugStore(s => s.rootNodeIds);
  const searchQuery = useSceneDebugStore(s => s.searchQuery);
  const setSearchQuery = useSceneDebugStore(s => s.setSearchQuery);

  const showBoundingBox = useCitiesStore(s => s.showBoundingBox);
  const showWireframe = useCitiesStore(s => s.showWireframe);
  const setShowBoundingBox = useCitiesStore(s => s.setShowBoundingBox);
  const setShowWireframe = useCitiesStore(s => s.setShowWireframe);

  const filteredRootNodeIds = useMemo(
    () => getFilteredRootNodeIds({ sceneTree, rootNodeIds, searchQuery } as any),
    [sceneTree, rootNodeIds, searchQuery],
  );

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.panelHeader}>
        <span className={styles.panelTitle}>Hierarchy</span>
        <span className={styles.panelCount}>{Object.keys(sceneTree).length} obj</span>
      </div>

      {/* Search */}
      <div className={styles.searchWrap}>
        <TextInput
          placeholder="Search nodes…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          size="xs"
          styles={{ input: { fontFamily: 'inherit', fontSize: 11 } }}
        />
      </div>

      {/* BBox / Wire toggles */}
      <div className={styles.toggleBar}>
        <Tooltip label="Toggle bounding box" withArrow>
          <Button
            size="xs"
            variant={showBoundingBox ? 'filled' : 'default'}
            color="teal"
            onClick={() => setShowBoundingBox(!showBoundingBox)}
            style={{ flex: 1 }}
          >
            BBox
          </Button>
        </Tooltip>
        <Tooltip label="Toggle wireframe" withArrow>
          <Button
            size="xs"
            variant={showWireframe ? 'filled' : 'default'}
            color="teal"
            onClick={() => setShowWireframe(!showWireframe)}
            style={{ flex: 1 }}
          >
            Wire
          </Button>
        </Tooltip>
      </div>

      {/* Tree */}
      <ScrollArea className={styles.treeScroll} type="scroll">
        {filteredRootNodeIds.length === 0 ? (
          <div style={{ padding: '16px 12px', opacity: 0.35, fontSize: 11, textAlign: 'center' }}>
            {searchQuery ? 'No matches' : 'No objects in scene'}
          </div>
        ) : (
          filteredRootNodeIds.map(id => {
            const node = sceneTree[id];
            if (!node) return null;
            return <TreeNode key={id} node={node} depth={0} />;
          })
        )}
      </ScrollArea>

      {/* Stats */}
      <StatsBar />
    </div>
  );
};

// ---------------------------------------------------------------------------
// PropertiesPanel — right column
// ---------------------------------------------------------------------------

export const PropertiesPanel: FC = () => {
  const sceneTree = useSceneDebugStore(s => s.sceneTree);
  const selectedObjectId = useSceneDebugStore(s => s.selectedObjectId);

  const selectedNode = useMemo(
    () => (selectedObjectId ? (sceneTree[selectedObjectId] ?? null) : null),
    [selectedObjectId, sceneTree],
  );

  if (!selectedNode) {
    return (
      <div className={styles.inspectorPanel}>
        <div className={styles.panelHeader}>
          <span className={styles.panelTitle}>Inspector</span>
        </div>
        <div className={styles.emptyState}>
          <FaCube size={20} style={{ opacity: 0.25 }} />
          <Text size="xs" c="dimmed">
            Select an object
          </Text>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.inspectorPanel}>
      {/* Object header */}
      <div className={styles.panelHeader}>
        <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
          <span style={{ opacity: 0.6 }}>{getTypeIcon(selectedNode.type)}</span>
          <div style={{ minWidth: 0 }}>
            <div
              className={styles.panelTitle}
              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {selectedNode.name || selectedNode.type}
            </div>
            <div style={{ fontSize: 9, opacity: 0.4 }}>{selectedNode.type}</div>
          </div>
        </Group>
      </div>

      <ScrollArea className={styles.inspectorScroll} type="scroll">
        <TransformEditor node={selectedNode} />
        <MaterialEditor node={selectedNode} />
        <InfoSection node={selectedNode} />
      </ScrollArea>
    </div>
  );
};

// ---------------------------------------------------------------------------
// SceneDebuggerPanel — legacy composed view
// ---------------------------------------------------------------------------

export const SceneDebuggerPanel: FC<{ embedded?: boolean }> = () => {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <HierarchyPanel />
      <div
        style={{
          borderTop: '1px solid var(--color-surface-border, rgba(128,128,128,0.15))',
          minHeight: 150,
        }}
      >
        <PropertiesPanel />
      </div>
    </div>
  );
};
