/**
 * CitiesTheatre — Main theatre/playback UI component for DeckGL 3D map
 *
 * Provides the Scene Outliner as the primary way to interact with the app.
 * - Left: Scene Outliner (scene graph hierarchy with Settings tool)
 * - Right: Detail panel (node properties or Settings panel)
 * - Toolbar: search + playback controls
 *
 * Embeddable inside the DeckGL map view as a floating overlay panel (toggleable),
 * or rendered as a standalone app.
 */

import { type FC, useState, useMemo } from 'react';
import { Box, Text, Tabs } from '@mantine/core';
import { useSkin } from '@fde-desktop/fde-core';
import { TheatreToolbar } from './TheatreToolbar';
import { SceneOutliner } from './SceneOutliner';
import { SceneElementProperties } from './SceneElementProperties';
import { SettingsPanel } from './SettingsPanel';
import { CityInfoPanel } from '../InfoSidebar/CityInfoPanel';
import styles from './CitiesTheatre.module.css';

interface CitiesTheatreProps {
  /** Render as full-screen app (true) or overlay panel (false, default) */
  fullScreen?: boolean;
}

export const CitiesTheatre: FC<CitiesTheatreProps> = ({ fullScreen = false }) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string | null>('scene');
  const skin = useSkin();

  // Derive skin-aware CSS vars that cascade to all children
  const cssVars = useMemo(() => {
    const wc = skin?.colors?.window; // Dracula: #44475a, Nord: #3b4252, ...
    if (!wc) return undefined;
    return {
      '--cities-bg': wc,
      '--cities-surface': wc,
      '--cities-border': `${wc}55`,
    } as React.CSSProperties;
  }, [skin]);

  const handleSelectNode = (nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    setSelectedTool(null);
  };

  const handleSelectTool = (tool: string | null) => {
    setSelectedTool(tool);
    if (tool) setSelectedNodeId(null);
  };

  const handleNavigateToScene = (nodeName: string) => {
    setSelectedNodeId(nodeName);
    setActiveTab('scene');
  };

  return (
    <div className={`${styles.root} ${fullScreen ? styles.rootFullScreen : ''}`} style={cssVars}>
      <TheatreToolbar />

      <div className={styles.main}>
        {/* Left: Scene Outliner */}
        <Box
          style={{
            flex: '0 0 220px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            padding: 8,
            borderRight: '1px solid var(--cities-border, var(--mantine-color-default-border))',
            background: 'var(--cities-bg, var(--mantine-color-default))',
          }}
        >
          <SceneOutliner
            onSelectNode={handleSelectNode}
            selectedNodeId={selectedNodeId}
            selectedTool={selectedTool}
            onSelectTool={handleSelectTool}
          />
        </Box>

        {/* Right: Detail panel */}
        <Box
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minWidth: 0,
            padding: 8,
          }}
        >
          {selectedTool === 'settings' ? (
            <SettingsPanel />
          ) : (
            <Tabs
              value={activeTab}
              onChange={setActiveTab}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}
            >
              <Tabs.List>
                <Tabs.Tab value="scene">Scene</Tabs.Tab>
                <Tabs.Tab value="city">City</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel value="scene" style={{ flex: 1, overflow: 'hidden', minHeight: 0 }}>
                {selectedNodeId ? (
                  <SceneElementProperties nodeId={selectedNodeId} />
                ) : (
                  <EmptyDetail />
                )}
              </Tabs.Panel>

              <Tabs.Panel value="city" style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
                <CityInfoPanel
                  hideDayNightControls
                  onNavigateToScene={handleNavigateToScene}
                />
              </Tabs.Panel>
            </Tabs>
          )}
        </Box>
      </div>
    </div>
  );
};

// ─── Empty state when nothing is selected ─────────────────────────────────

const EmptyDetail: FC = () => (
  <Box
    style={{
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <Text size="sm" c="dimmed" ta="center" style={{ fontStyle: 'italic' }}>
      Select a node in the Scene Outliner to edit its properties
    </Text>
  </Box>
);
