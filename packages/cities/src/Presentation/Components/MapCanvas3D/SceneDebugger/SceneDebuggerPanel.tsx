/**
 * SceneDebuggerPanel — DOM overlay for scene debugging UI
 *
 * Renders OUTSIDE the R3F Canvas as a DOM element.
 * Reads from sceneDebugStore for scene tree and selected object.
 * Supports: hierarchy browse, transform editing, material editing,
 * visibility toggle, bounding box, wireframe, FPS/stats.
 *
 * Exports:
 *  - HierarchyPanel  — left column: tree + search + stats + bbox/wire toggles
 *  - PropertiesPanel — right column: transform + material inspector for selected node
 *  - SceneDebuggerPanel — composed panel (both columns stacked, legacy)
 */

import { type FC, useMemo, useCallback, useRef } from 'react';
import { useSceneDebugStore, getFilteredRootNodeIds, type SceneTreeNode } from './sceneDebugStore';
import { useCitiesStore } from '../../../../Infrastructure/Stores/citiesStore';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const SEARCH_STYLE: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  background: 'rgba(0, 0, 0, 0.3)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  borderRadius: 4,
  color: '#fff',
  fontSize: 11,
  outline: 'none',
};

const TREE_CONTAINER_STYLE: React.CSSProperties = {
  flex: 1,
  overflow: 'auto',
  padding: '4px 0',
  minHeight: 80,
};

const TREE_NODE_STYLE: React.CSSProperties = {
  padding: '3px 8px 3px 12px',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 4,
};

const TOGGLE_BTN_STYLE: React.CSSProperties = {
  padding: '3px 7px',
  background: 'rgba(255, 255, 255, 0.1)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  borderRadius: 4,
  color: '#fff',
  fontSize: 10,
  cursor: 'pointer',
};

const SECTION_LABEL: React.CSSProperties = {
  fontSize: 9,
  opacity: 0.5,
  textTransform: 'uppercase',
  letterSpacing: 1,
  marginBottom: 4,
  marginTop: 8,
};

const PROP_ROW: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '60px 1fr 1fr 1fr',
  alignItems: 'center',
  gap: 4,
  padding: '2px 0',
};

const NUM_INPUT: React.CSSProperties = {
  width: '100%',
  background: 'rgba(255,255,255,0.07)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 3,
  color: '#fff',
  fontSize: 10,
  padding: '2px 4px',
  outline: 'none',
  textAlign: 'right',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getSceneObject(id: string): any | null {
  const scene = (window as any).__debugScene;
  if (!scene) return null;
  return scene.getObjectByProperty('uuid', id) ?? null;
}

// ---------------------------------------------------------------------------
// NumberInput
// ---------------------------------------------------------------------------

interface NumberInputProps {
  value: number;
  onChange: (v: number) => void;
  step?: number;
}

const NumberInput: FC<NumberInputProps> = ({ value, onChange, step = 0.01 }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <input
      ref={inputRef}
      type="number"
      style={NUM_INPUT}
      defaultValue={value.toFixed(3)}
      step={step}
      onBlur={e => {
        const v = parseFloat(e.currentTarget.value);
        if (!isNaN(v)) onChange(v);
      }}
      onKeyDown={e => {
        if (e.key === 'Enter') inputRef.current?.blur();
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

const TransformEditor: FC<TransformEditorProps> = ({ node }) => {
  const applyTransform = useCallback(
    (prop: 'position' | 'rotation' | 'scale', axis: 'x' | 'y' | 'z', value: number) => {
      const obj = getSceneObject(node.id);
      if (!obj) return;
      obj[prop][axis] = value;
    },
    [node.id],
  );

  const rows: Array<{
    label: string;
    prop: 'position' | 'rotation' | 'scale';
    color: string;
    step: number;
  }> = [
    { label: 'Position', prop: 'position', color: '#ff6b6b', step: 0.1 },
    { label: 'Rotation', prop: 'rotation', color: '#4ecdc4', step: 0.01 },
    { label: 'Scale', prop: 'scale', color: '#ffe66d', step: 0.01 },
  ];

  return (
    <>
      <div style={SECTION_LABEL}>Transform</div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '60px 1fr 1fr 1fr',
          gap: 4,
          marginBottom: 2,
        }}
      >
        <span />
        {['X', 'Y', 'Z'].map(ax => (
          <span key={ax} style={{ fontSize: 9, opacity: 0.5, textAlign: 'center' }}>
            {ax}
          </span>
        ))}
      </div>
      {rows.map(({ label, prop, color, step }) => (
        <div key={prop} style={{ ...PROP_ROW, color }}>
          <span style={{ fontSize: 10 }}>{label}</span>
          {(['x', 'y', 'z'] as const).map(axis => (
            <NumberInput
              key={axis}
              value={node[prop][axis]}
              step={step}
              onChange={v => applyTransform(prop, axis, v)}
            />
          ))}
        </div>
      ))}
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
  const { material } = node;
  if (!material) return null;

  const applyMaterial = useCallback(
    (prop: string, value: number | string | boolean) => {
      const obj = getSceneObject(node.id);
      if (!obj?.material) return;
      (obj.material as any)[prop] = value;
      obj.material.needsUpdate = true;
    },
    [node.id],
  );

  return (
    <>
      <div style={SECTION_LABEL}>Material</div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{ fontSize: 10, opacity: 0.7, width: 60 }}>Color</span>
        <input
          type="color"
          defaultValue={material.color}
          style={{
            width: 28,
            height: 18,
            cursor: 'pointer',
            border: 'none',
            background: 'none',
            padding: 0,
          }}
          onInput={e => {
            const obj = getSceneObject(node.id);
            if (obj?.material?.color) obj.material.color.set(e.currentTarget.value);
          }}
        />
        <span style={{ fontSize: 10, opacity: 0.5 }}>{material.color}</span>
      </div>

      {[
        { label: 'Roughness', prop: 'roughness', value: material.roughness },
        { label: 'Metalness', prop: 'metalness', value: material.metalness },
        { label: 'Opacity', prop: 'opacity', value: material.opacity },
      ].map(({ label, prop, value }) => (
        <div key={prop} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
          <span style={{ fontSize: 10, opacity: 0.7, width: 60 }}>{label}</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            defaultValue={value}
            style={{ flex: 1 }}
            onInput={e => applyMaterial(prop, parseFloat(e.currentTarget.value))}
          />
          <span style={{ fontSize: 10, opacity: 0.5, width: 32, textAlign: 'right' }}>
            {value.toFixed(2)}
          </span>
        </div>
      ))}
    </>
  );
};

// ---------------------------------------------------------------------------
// Stats bar
// ---------------------------------------------------------------------------

export const StatsBar: FC = () => {
  const stats = useSceneDebugStore(s => s.stats);
  return (
    <div style={{ display: 'flex', gap: 10, fontSize: 9, opacity: 0.6 }}>
      <span style={{ color: stats.fps < 30 ? '#f66' : stats.fps < 50 ? '#fa0' : '#4a9' }}>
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

  const childNodes = useMemo(() => {
    if (!isExpanded || !hasChildren) return null;
    return node.childIds.map(childId => {
      const child = sceneTree[childId];
      if (!child) return null;
      return <TreeNode key={childId} node={child} depth={depth + 1} />;
    });
  }, [isExpanded, hasChildren, node.childIds, sceneTree, depth]);

  const typeIcon =
    node.type === 'Mesh'
      ? '▣'
      : node.type === 'Group'
        ? '▤'
        : node.type === 'DirectionalLight' ||
            node.type === 'AmbientLight' ||
            node.type === 'PointLight'
          ? '◉'
          : '◦';

  return (
    <>
      <div
        style={{
          ...TREE_NODE_STYLE,
          paddingLeft: 12 + depth * 12,
          background: isSelected ? 'rgba(74, 170, 153, 0.25)' : 'transparent',
        }}
        onClick={() => selectObject(node.id)}
      >
        {hasChildren ? (
          <span
            style={{ width: 12, cursor: 'pointer', opacity: 0.5, flexShrink: 0 }}
            onClick={e => {
              e.stopPropagation();
              toggleNodeExpanded(node.id);
            }}
          >
            {isExpanded ? '▾' : '▸'}
          </span>
        ) : (
          <span style={{ width: 12, flexShrink: 0 }} />
        )}

        <span
          title={node.visible ? 'Hide' : 'Show'}
          style={{
            opacity: node.visible ? 0.8 : 0.3,
            cursor: 'pointer',
            flexShrink: 0,
            fontSize: 11,
          }}
          onClick={toggleVisibility}
        >
          {node.visible ? '◉' : '○'}
        </span>

        <span style={{ opacity: 0.5, flexShrink: 0 }}>{typeIcon}</span>

        <span
          style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {node.name}
        </span>

        <span style={{ fontSize: 9, opacity: 0.35, flexShrink: 0 }}>{node.type}</span>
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
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '8px 10px 6px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontWeight: 'bold', fontSize: 11 }}>Hierarchy</span>
        <span style={{ fontSize: 9, opacity: 0.4 }}>{Object.keys(sceneTree).length} obj</span>
      </div>

      {/* Search */}
      <div style={{ padding: '6px 8px 4px' }}>
        <input
          type="text"
          placeholder="Search nodes…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={SEARCH_STYLE}
        />
      </div>

      {/* Toggle buttons */}
      <div style={{ padding: '0 8px 6px', display: 'flex', gap: 4 }}>
        <button
          onClick={() => setShowBoundingBox(showBoundingBox >= 0.5 ? 0 : 1)}
          style={{
            ...TOGGLE_BTN_STYLE,
            background:
              showBoundingBox >= 0.5 ? 'rgba(74, 170, 153, 0.35)' : 'rgba(255,255,255,0.08)',
          }}
        >
          BBox
        </button>
        <button
          onClick={() => setShowWireframe(showWireframe >= 0.5 ? 0 : 1)}
          style={{
            ...TOGGLE_BTN_STYLE,
            background:
              showWireframe >= 0.5 ? 'rgba(74, 170, 153, 0.35)' : 'rgba(255,255,255,0.08)',
          }}
        >
          Wire
        </button>
      </div>

      {/* Tree view */}
      <div style={TREE_CONTAINER_STYLE}>
        {filteredRootNodeIds.length === 0 ? (
          <div style={{ padding: 12, opacity: 0.4, textAlign: 'center' }}>No objects found</div>
        ) : (
          filteredRootNodeIds.map(id => {
            const node = sceneTree[id];
            if (!node) return null;
            return <TreeNode key={id} node={node} depth={0} />;
          })
        )}
      </div>

      {/* Stats footer */}
      <div
        style={{
          padding: '6px 10px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <StatsBar />
      </div>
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
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '8px 10px 6px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <span style={{ fontWeight: 'bold', fontSize: 11 }}>Inspector</span>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.3,
            fontSize: 10,
          }}
        >
          Select an object
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '8px 10px 6px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ fontWeight: 'bold', fontSize: 11 }}>{selectedNode.name}</div>
        <div style={{ fontSize: 9, opacity: 0.5, marginTop: 2 }}>
          {selectedNode.type} · {selectedNode.id.slice(0, 8)}…
        </div>
      </div>

      {/* Inspector body */}
      <div style={{ flex: 1, overflow: 'auto', padding: '8px 10px' }}>
        <TransformEditor node={selectedNode} />
        <MaterialEditor node={selectedNode} />

        <div style={{ ...SECTION_LABEL, marginTop: 8 }}>Info</div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '2px 0',
            fontSize: 10,
          }}
        >
          <span style={{ opacity: 0.6 }}>Visible</span>
          <span style={{ color: selectedNode.visible ? '#4a9' : '#f66' }}>
            {selectedNode.visible ? 'Yes' : 'No'}
          </span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '2px 0',
            fontSize: 10,
          }}
        >
          <span style={{ opacity: 0.6 }}>Children</span>
          <span>{selectedNode.childIds.length}</span>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// SceneDebuggerPanel — legacy composed view (both columns stacked)
// ---------------------------------------------------------------------------

export const SceneDebuggerPanel: FC<{ embedded?: boolean }> = () => {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'transparent',
        fontFamily: 'monospace',
        fontSize: 11,
        color: '#e0e0e0',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <HierarchyPanel />
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', minHeight: 100 }}>
        <PropertiesPanel />
      </div>
    </div>
  );
};
