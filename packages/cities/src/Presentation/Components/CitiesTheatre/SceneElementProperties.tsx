/**
 * SceneElementProperties — Schema-driven property editor for selected scene node
 *
 * When a node is selected in the SceneOutliner, this panel reads the node's
 * schema from SCENE_ELEMENT_SCHEMAS and renders the appropriate Mantine
 * controls for each property.
 *
 * Supports: number → Slider + NumberInput, boolean → Switch, color → ColorInput,
 * select → Select, text → TextInput.
 *
 * Also renders "Insert Custom Code" editor for mesh nodes with GLSL injection hooks.
 */

import { type FC, useMemo, useCallback } from 'react';
import {
  Box,
  Text,
  Stack,
  Group,
  Slider,
  NumberInput,
  Switch,
  Select,
  ColorInput,
  TextInput,
  Textarea,
  ActionIcon,
  Tooltip,
  Button,
} from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
import { SCENE_ELEMENT_SCHEMAS } from '../../SceneGraph/sceneElementSchemas';
import type { PropKind } from '../../SceneGraph/sceneElementSchemas';
import { camelToTitle } from '../../../Shared/Utils';

// ============================================================================
// SceneElementProperties Props
// ============================================================================

interface SceneElementPropertiesProps {
  /** ID of the selected scene node, or null if nothing selected */
  nodeId: string | null;
}

// ============================================================================
// SceneElementProperties Component
// ============================================================================

export const SceneElementProperties: FC<SceneElementPropertiesProps> = ({ nodeId }) => {
  const sceneNodes = useCitiesStore(s => s.sceneNodes);
  const updateNodeProperty = useCitiesStore(s => s.updateNodeProperty);
  const toggleNode = useCitiesStore(s => s.toggleNode);
  const removeSceneNode = useCitiesStore(s => s.removeSceneNode);
  const resetNodeValues = useCitiesStore(s => s.resetNodeValues);

  const node = useMemo(() => sceneNodes.find(n => n.id === nodeId) ?? null, [sceneNodes, nodeId]);
  const schema = useMemo(() => (node ? SCENE_ELEMENT_SCHEMAS[node.schemaType] : null), [node]);

  // Bridge: sync special node values to actual store fields
  const handlePropertyChange = useCallback(
    (key: string, value: unknown) => {
      if (!node) return;
      // Always update the scene node
      updateNodeProperty(node.id, key, value);

      // Bridge to store setters for nodes that affect legacy/three.js consumers
      const store = useCitiesStore.getState() as unknown as Record<string, (v: unknown) => void>;

      if (node.schemaType === 'camera') {
        const camSetter = `setCam${key.charAt(0).toUpperCase() + key.slice(1)}`;
        if (typeof store[camSetter] === 'function') store[camSetter](value);
      } else if (node.schemaType === 'time-controls') {
        const setterName = `set${key.charAt(0).toUpperCase() + key.slice(1)}`;
        if (typeof store[setterName] === 'function') store[setterName](value);
      } else if (node.schemaType === 'map-style') {
        if (typeof store.setMapStyle === 'function') store.setMapStyle(value);
      } else if (node.schemaType === 'terrain') {
        if (key === 'exaggeration' && typeof store.setTerrainExaggeration === 'function')
          store.setTerrainExaggeration(value);
        if (key === 'enabled' && typeof store.setTerrainEnabled === 'function')
          store.setTerrainEnabled(value);
      } else if (node.schemaType === 'fog') {
        const fogSetter = `setFog${key.charAt(0).toUpperCase() + key.slice(1)}`;
        if (typeof store[fogSetter] === 'function') store[fogSetter](value);
      } else if (node.schemaType === 'vignette') {
        const setterName = `setVignette${key.charAt(0).toUpperCase() + key.slice(1)}`;
        if (typeof store[setterName] === 'function') store[setterName](value);
      } else if (node.schemaType === 'tone-mapping') {
        const setterName = `setToneMapping${key.charAt(0).toUpperCase() + key.slice(1)}`;
        if (typeof store[setterName] === 'function') store[setterName](value);
      } else if (node.schemaType === 'ambient-light') {
        // Bridge ambient-light intensity → flat store (color is read from sceneNodes by three.js)
        if (key === 'intensity' && typeof store.setAmbientIntensity === 'function')
          store.setAmbientIntensity(value);
      } else if (node.schemaType === 'directional-light') {
        // Bridge directional-light props → flat store (direction is read from sceneNodes by three.js)
        if (key === 'intensity' && typeof store.setDirectionalIntensity === 'function')
          store.setDirectionalIntensity(value);
        if (key === 'color' && typeof store.setSunColor === 'function') store.setSunColor(value);
        if (key === 'castShadow') {
          const shadowNode = sceneNodes.find(n => n.schemaType === 'shadow-settings');
          if (shadowNode) updateNodeProperty(shadowNode.id, 'enabled', value);
        }
      } else if (node.schemaType === 'shadow-settings' && key === 'enabled') {
        // Sync Shadows > Enable Shadows with Sun > Cast Shadows
        const sunNode = sceneNodes.find(n => n.schemaType === 'directional-light');
        if (sunNode) updateNodeProperty(sunNode.id, 'castShadow', value);
      }
    },
    [node, updateNodeProperty, sceneNodes],
  );

  const handleRemove = useCallback(() => {
    if (nodeId) removeSceneNode(nodeId);
  }, [nodeId, removeSceneNode]);

  // Nothing selected
  if (!node || !schema) {
    return (
      <Box style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Text size="sm" c="dimmed" fs="italic">
          Select an element in the Scene tree
        </Text>
      </Box>
    );
  }

  return (
    <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <Group gap={6} mb={4} justify="space-between">
        <Group gap={6}>
          <Text span size="lg">
            {schema.icon}
          </Text>
          <Text size="sm" fw={600}>
            {node.label}
          </Text>
        </Group>
        <Group gap={4}>
          <Tooltip label="Reset to defaults" withArrow>
            <ActionIcon
              size="sm"
              variant="subtle"
              color="gray"
              onClick={() => resetNodeValues(node.id)}
            >
              <svg
                width="16"
                height="16"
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
          <Tooltip label={node.enabled ? 'Disable' : 'Enable'} withArrow>
            <ActionIcon
              size="sm"
              variant="subtle"
              color={node.enabled ? 'blue' : 'gray'}
              onClick={() => toggleNode(node.id)}
            >
              {node.enabled ? '👁' : '👁‍🗨'}
            </ActionIcon>
          </Tooltip>
          {!node.locked && (
            <Tooltip label="Remove element" withArrow>
              <ActionIcon size="sm" variant="subtle" color="red" onClick={handleRemove}>
                🗑️
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Group>

      {/* Type badge */}
      <Text size="xs" c="dimmed" mb={8}>
        {schema.type} · {schema.category}
      </Text>

      {/* Properties */}
      <Box style={{ flex: 1, overflow: 'auto' }}>
        <Stack gap={6}>
          {Object.entries(schema.properties).map(([key, prop]) => (
            <PropertyRow
              key={key}
              propKey={key}
              propSchema={prop}
              value={node.values[key]}
              onChange={v => handlePropertyChange(key, v)}
            />
          ))}
        </Stack>

        {/* Camera actions */}
        {node.schemaType === 'camera' && (
          <Group gap={6} mt={8}>
            <Tooltip label="Save current map view to this camera" withArrow>
              <Button
                size="xs"
                variant="light"
                leftSection="📷"
                onClick={() => {
                  const store = useCitiesStore.getState();
                  updateNodeProperty(node.id, 'lat', store.camLat);
                  updateNodeProperty(node.id, 'lon', store.camLon);
                  updateNodeProperty(node.id, 'zoom', store.camZoom);
                  updateNodeProperty(node.id, 'pitch', store.camPitch);
                  updateNodeProperty(node.id, 'bearing', store.camBearing);
                }}
              >
                Capture View
              </Button>
            </Tooltip>
            <Tooltip label="Fly to this camera position" withArrow>
              <Button
                size="xs"
                variant="filled"
                leftSection="🎯"
                onClick={() => {
                  const v = node.values;
                  useCitiesStore.getState().setFlyToTarget({
                    longitude: v.lon as number,
                    latitude: v.lat as number,
                    zoom: v.zoom as number,
                    pitch: v.pitch as number,
                    bearing: v.bearing as number,
                  });
                }}
              >
                Fly To
              </Button>
            </Tooltip>
          </Group>
        )}

        {/* Custom Shader Injection */}
        {schema.defaultInject && (
          <CustomShaderEditor nodeId={node.id} node={node} defaultInject={schema.defaultInject} />
        )}
      </Box>
    </Box>
  );
};

// ============================================================================
// Property Row — renders the appropriate Mantine control per kind
// ============================================================================

interface PropertyRowProps {
  propKey: string;
  propSchema: {
    kind: PropKind;
    label?: string;
    min?: number;
    max?: number;
    step?: number;
    options?: readonly string[];
  };
  value: unknown;
  onChange: (value: unknown) => void;
}

const PropertyRow: FC<PropertyRowProps> = ({ propKey, propSchema, value, onChange }) => {
  const label = propSchema.label ?? camelToTitle(propKey);

  switch (propSchema.kind) {
    case 'boolean':
      return (
        <Group justify="space-between" gap="xs">
          <Text size="xs" c="dimmed" lineClamp={1}>
            {label}
          </Text>
          <Switch
            size="xs"
            checked={!!value}
            onChange={e => onChange(e.currentTarget.checked)}
            color="blue"
            label={value ? 'On' : 'Off'}
          />
        </Group>
      );

    case 'number': {
      const min = propSchema.min ?? 0;
      const max = propSchema.max ?? 1;
      const step = propSchema.step ?? (max - min) / 200;
      return (
        <Group gap="xs" align="flex-end">
          <Text size="xs" c="dimmed" lineClamp={1} style={{ minWidth: 100 }}>
            {label}
          </Text>
          <Slider
            size="xs"
            min={min}
            max={max}
            step={step}
            value={value as number}
            onChange={v => onChange(v)}
            style={{ flex: 1, minWidth: 60 }}
            color="blue"
            label={null}
          />
          <NumberInput
            size="xs"
            value={value as number}
            onChange={v => {
              const n = typeof v === 'number' ? v : parseFloat(String(v));
              if (!isNaN(n)) onChange(n);
            }}
            step={step}
            min={min}
            max={max}
            maw={65}
            decimalScale={3}
          />
        </Group>
      );
    }

    case 'color':
      return (
        <Group justify="space-between" gap="xs">
          <Text size="xs" c="dimmed" lineClamp={1}>
            {label}
          </Text>
          <ColorInput
            size="xs"
            format="hex"
            value={value as string}
            onChange={v => onChange(v)}
            swatches={[
              '#ffee88',
              '#ffdd44',
              '#ffaa00',
              '#ffffff',
              '#ff8844',
              '#ff6666',
              '#66ccff',
              '#88dd88',
            ]}
            swatchesPerRow={4}
            w={130}
          />
        </Group>
      );

    case 'select':
      return (
        <Group justify="space-between" gap="xs">
          <Text size="xs" c="dimmed" lineClamp={1}>
            {label}
          </Text>
          <Select
            size="xs"
            searchable
            clearable={false}
            value={value as string}
            onChange={v => {
              if (v) onChange(v);
            }}
            data={(propSchema.options ?? []).map(o => ({ value: o, label: o }))}
            w={130}
          />
        </Group>
      );

    case 'text':
      return (
        <Group justify="space-between" gap="xs">
          <Text size="xs" c="dimmed" lineClamp={1}>
            {label}
          </Text>
          <TextInput
            size="xs"
            value={value as string}
            onChange={e => onChange(e.currentTarget.value)}
            w={180}
          />
        </Group>
      );

    case 'vector3': {
      const vec = (value as { x?: number; y?: number; z?: number } | null | undefined) ?? {};
      return (
        <Group gap={4} align="flex-end">
          <Text size="xs" c="dimmed" lineClamp={1} style={{ minWidth: 90 }}>
            {label}
          </Text>
          <Text size="xs" c="red" style={{ minWidth: 10 }}>
            X
          </Text>
          <NumberInput
            size="xs"
            value={vec.x ?? 0}
            onChange={v => {
              const n = typeof v === 'number' ? v : parseFloat(String(v));
              if (!isNaN(n)) onChange({ ...(vec as object), x: n });
            }}
            maw={55}
            decimalScale={2}
            hideControls
            styles={{ input: { fontSize: 10, padding: '0 4px' } }}
          />
          <Text size="xs" c="green" style={{ minWidth: 10 }}>
            Y
          </Text>
          <NumberInput
            size="xs"
            value={vec.y ?? 0}
            onChange={v => {
              const n = typeof v === 'number' ? v : parseFloat(String(v));
              if (!isNaN(n)) onChange({ ...(vec as object), y: n });
            }}
            maw={55}
            decimalScale={2}
            hideControls
            styles={{ input: { fontSize: 10, padding: '0 4px' } }}
          />
          <Text size="xs" c="blue" style={{ minWidth: 10 }}>
            Z
          </Text>
          <NumberInput
            size="xs"
            value={vec.z ?? 0}
            onChange={v => {
              const n = typeof v === 'number' ? v : parseFloat(String(v));
              if (!isNaN(n)) onChange({ ...(vec as object), z: n });
            }}
            maw={55}
            decimalScale={2}
            hideControls
            styles={{ input: { fontSize: 10, padding: '0 4px' } }}
          />
        </Group>
      );
    }

    default:
      return null;
  }
};

// ============================================================================
// Custom Shader Editor — GLSL injection hooks
// ============================================================================

interface CustomShaderEditorProps {
  nodeId: string;
  node: { customInject?: Record<string, string>; values: Record<string, unknown> };
  defaultInject: Record<string, string>;
}

const CustomShaderEditor: FC<CustomShaderEditorProps> = ({ nodeId, node, defaultInject }) => {
  const hooks = node.customInject ?? defaultInject;
  const setNodeCustomInject = useCallback(
    (hookKey: string, code: string) => {
      useCitiesStore.getState().updateNodeProperty(nodeId, `__customInject`, {
        ...(node.customInject ?? defaultInject),
        [hookKey]: code,
      });
    },
    [nodeId, node.customInject, defaultInject],
  );

  return (
    <Box mt={12}>
      <Text size="xs" fw={600} c="dimmed" mb={4}>
        Insert Custom Code (GLSL)
      </Text>
      <Text size="xs" c="dimmed" mb={6}>
        Inject custom GLSL into shader hooks. Access to{' '}
        <Text span size="xs" component="code" c="blue">
          color
        </Text>
        ,{' '}
        <Text span size="xs" component="code" c="blue">
          geometry.normal
        </Text>
        ,{' '}
        <Text span size="xs" component="code" c="blue">
          sunLighting.*
        </Text>
      </Text>
      {Object.entries(hooks).map(([hookKey, code]) => (
        <Box key={hookKey} mb={6}>
          <Text size="xs" c="blue" mb={2}>
            {hookKey}
          </Text>
          <Textarea
            size="xs"
            value={code}
            onChange={e => setNodeCustomInject(hookKey, e.currentTarget.value)}
            minRows={2}
            maxRows={6}
            styles={{
              input: {
                fontFamily: 'monospace',
                fontSize: 11,
                lineHeight: 1.4,
              },
            }}
          />
        </Box>
      ))}
    </Box>
  );
};
