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

import { type FC, useState, useMemo, useEffect } from 'react';
import { Box, Text, Tabs, UnstyledButton } from '@mantine/core';
import { useSkin } from '@fde-desktop/fde-core';
import { TheatreToolbar } from './TheatreToolbar';
import { TheatreSection } from './TheatreSection';
import { SceneOutliner } from './SceneOutliner';
import { SceneGraphTree } from './SceneGraphTree';
import { SceneGraphProperties } from './SceneGraphProperties';
import { SceneElementProperties } from './SceneElementProperties';
import { SettingsPanel } from './SettingsPanel';
import { CityInfoPanel } from '../InfoSidebar/CityInfoPanel';
import { useCitiesStore } from '../../../Infrastructure/Stores/citiesStore';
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
  const viewMode = useCitiesStore(s => s.viewMode);
  const selectedObjectUuid = useCitiesStore(s => s.selectedObjectUuid);
  const selectedPropertyGroup = useCitiesStore(s => s.selectedPropertyGroup);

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

  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);
  useEffect(() => {
    const handler = () => setViewportHeight(window.innerHeight);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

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
            flex: '0 0 260px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            padding: 8,
            borderRight: '1px solid var(--cities-border, var(--mantine-color-default-border))',
            background: 'var(--cities-bg, var(--mantine-color-default))',
          }}
        >
          {viewMode === '3d' || viewMode === '3d-three' ? (
            <>
              <UnstyledButton
                onClick={() => handleSelectTool(selectedTool === 'settings' ? null : 'settings')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 8px',
                  width: '100%',
                  borderRadius: 3,
                  cursor: 'pointer',
                  background:
                    selectedTool === 'settings' ? 'var(--mantine-color-blue-light)' : 'transparent',
                  color:
                    selectedTool === 'settings'
                      ? 'var(--mantine-color-blue-light-color)'
                      : undefined,
                  fontSize: 12,
                  marginBottom: 4,
                }}
              >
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
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <Text size="xs">Settings</Text>
              </UnstyledButton>
              <SceneGraphTree />
            </>
          ) : (
            <SceneOutliner
              onSelectNode={handleSelectNode}
              selectedNodeId={selectedNodeId}
              selectedTool={selectedTool}
              onSelectTool={handleSelectTool}
            />
          )}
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
          ) : viewMode === '3d' || viewMode === '3d-three' ? (
            <Tabs
              value={activeTab}
              onChange={setActiveTab}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <Tabs.List>
                <Tabs.Tab value="scene">Scene</Tabs.Tab>
                <Tabs.Tab value="city">City</Tabs.Tab>
              </Tabs.List>

              <Tabs.Panel
                value="scene"
                style={{
                  flex: 1,
                  overflow: 'auto',
                  minHeight: 0,
                  maxHeight: viewportHeight - 120,
                }}
              >
                {selectedPropertyGroup ? (
                  <Box style={{ padding: 8 }}>
                    <TheatreSection groupName={selectedPropertyGroup as any} defaultOpen />
                  </Box>
                ) : selectedObjectUuid ? (
                  <SceneGraphProperties />
                ) : (
                  <EmptyDetail />
                )}
              </Tabs.Panel>

              <Tabs.Panel value="city" style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
                <CityInfoPanel hideDayNightControls onNavigateToScene={handleNavigateToScene} />
              </Tabs.Panel>
            </Tabs>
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
                <CityInfoPanel hideDayNightControls onNavigateToScene={handleNavigateToScene} />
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
