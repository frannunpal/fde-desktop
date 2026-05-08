/**
 * SceneOutliner — Blender-style scene hierarchy with eye (visibility) toggles
 *
 * Renders ALL scene elements in a collapsible tree, grouped by category.
 * Each element has a clickable eye icon that toggles its visibility in real time.
 * Reads/writes directly from/to the Zustand store.
 */
import { type FC, useState } from 'react';
import { Box, Text, Collapse, UnstyledButton, useMantineTheme, Group } from '@mantine/core';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';

// ─── Icons ──────────────────────────────────────────────────────────────────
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

// ─── Types ──────────────────────────────────────────────────────────────────

interface SceneItem {
  id: string;
  label: string;
  /** Zustand store getter: returns boolean visibility */
  getEnabled: () => boolean;
  /** Zustand store setter: sets visibility */
  setEnabled: (v: boolean) => void;
}

interface SceneCategory {
  label: string;
  icon: string;
  items: SceneItem[];
}

// ─── Scene data ─────────────────────────────────────────────────────────────

function useSceneData(): SceneCategory[] {
  return [
    {
      label: 'Mapbox Layers',
      icon: '🗺️',
      items: [
        {
          id: 'terrain',
          label: 'Terrain',
          getEnabled: () => useCitiesStore.getState().terrainEnabled,
          setEnabled: v => useCitiesStore.getState().setTerrainEnabled(v),
        },
        {
          id: 'buildings',
          label: 'Buildings',
          getEnabled: () => useCitiesStore.getState().buildingsEnabled,
          setEnabled: v => useCitiesStore.getState().setBuildingsEnabled(v),
        },
        {
          id: 'roads',
          label: 'Roads',
          getEnabled: () => useCitiesStore.getState().roadsEnabled,
          setEnabled: v => useCitiesStore.getState().setRoadsEnabled(v),
        },
        {
          id: 'parks',
          label: 'Parks',
          getEnabled: () => useCitiesStore.getState().parksEnabled,
          setEnabled: v => useCitiesStore.getState().setParksEnabled(v),
        },
        {
          id: 'river',
          label: 'River',
          getEnabled: () => useCitiesStore.getState().riverEnabled,
          setEnabled: v => useCitiesStore.getState().setRiverEnabled(v),
        },
        {
          id: 'sea',
          label: 'Sea',
          getEnabled: () => useCitiesStore.getState().seaEnabled,
          setEnabled: v => useCitiesStore.getState().setSeaEnabled(v),
        },
      ],
    },
    {
      label: 'Atmosphere',
      icon: '🌤️',
      items: [
        {
          id: 'sky',
          label: 'Sky',
          getEnabled: () => useCitiesStore.getState().skyEnabled,
          setEnabled: v => useCitiesStore.getState().setSkyEnabled(v),
        },
        {
          id: 'clouds',
          label: 'Clouds',
          getEnabled: () => useCitiesStore.getState().cloudEnabled,
          setEnabled: v => useCitiesStore.getState().setCloudEnabled(v),
        },
      ],
    },
    {
      label: 'Lighting',
      icon: '💡',
      items: [
        // Lighting toggles use opacity-like controls; for now we add key ones
        {
          id: 'fog',
          label: 'Fog',
          getEnabled: () => useCitiesStore.getState().fogDensity > 0,
          setEnabled: v => useCitiesStore.getState().setFogDensity(v ? 0.0002 : 0),
        },
      ],
    },
  ];
}

// ─── Components ─────────────────────────────────────────────────────────────

const SceneRow: FC<{ item: SceneItem }> = ({ item }) => {
  const theme = useMantineTheme();
  const [enabled, setEnabledState] = useState(item.getEnabled());

  const toggle = () => {
    const next = !enabled;
    setEnabledState(next);
    item.setEnabled(next);
  };

  return (
    <Group
      gap={4}
      px={8}
      py={3}
      style={{ borderRadius: 3, cursor: 'pointer' }}
      onMouseEnter={e => (e.currentTarget.style.background = theme.colors.dark[6])}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
    >
      <UnstyledButton
        onClick={toggle}
        style={{
          display: 'flex',
          alignItems: 'center',
          color: enabled ? theme.colors.blue[4] : theme.colors.dark[3],
          lineHeight: 1,
        }}
      >
        {enabled ? <EyeOpen /> : <EyeClosed />}
      </UnstyledButton>
      <Text
        size="xs"
        c={enabled ? theme.colors.dark[0] : theme.colors.dark[3]}
        style={{ userSelect: 'none' }}
      >
        {item.label}
      </Text>
    </Group>
  );
};

const SceneCategoryGroup: FC<{ category: SceneCategory; defaultOpen?: boolean }> = ({
  category,
  defaultOpen = true,
}) => {
  const theme = useMantineTheme();
  const [open, setOpen] = useState(defaultOpen);

  // Force re-render on store changes that affect items in this category
  useCitiesStore(s => {
    // Subscribe to all relevant fields
    if (category.label === 'Mapbox Layers') {
      return (
        s.terrainEnabled ||
        s.buildingsEnabled ||
        s.roadsEnabled ||
        s.parksEnabled ||
        s.riverEnabled ||
        s.seaEnabled
      );
    }
    if (category.label === 'Atmosphere') {
      return s.skyEnabled || s.cloudEnabled;
    }
    if (category.label === 'Lighting') {
      return s.fogDensity;
    }
    return false;
  });

  return (
    <Box>
      <UnstyledButton
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '5px 8px',
          width: '100%',
          borderRadius: 3,
          color: theme.colors.dark[2],
          fontSize: 11,
          fontWeight: 600,
          textTransform: 'uppercase' as const,
          letterSpacing: '0.06em',
        }}
      >
        <Chevron open={open} />
        <Text span size="xs">
          {category.icon}
        </Text>
        <Text span size="xs">
          {category.label}
        </Text>
      </UnstyledButton>
      <Collapse expanded={open}>
        {category.items.map(item => (
          <SceneRow key={item.id} item={item} />
        ))}
      </Collapse>
    </Box>
  );
};

// ─── Main export ────────────────────────────────────────────────────────────

export const SceneOutliner: FC = () => {
  const theme = useMantineTheme();
  const categories = useSceneData();

  return (
    <Box style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Text
        size="xs"
        fw={600}
        tt="uppercase"
        style={{ letterSpacing: '0.06em', color: theme.colors.dark[3], padding: '4px 0 8px' }}
      >
        Scene Outliner
      </Text>
      <Box style={{ flex: 1, overflow: 'auto' }}>
        {categories.map(cat => (
          <SceneCategoryGroup key={cat.label} category={cat} />
        ))}
      </Box>
    </Box>
  );
};
