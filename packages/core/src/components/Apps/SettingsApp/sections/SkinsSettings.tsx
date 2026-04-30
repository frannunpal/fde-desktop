import { type FC, useCallback } from 'react';
import { SimpleGrid, SegmentedControl, Text, Stack } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../stores/settingsStore';
import { getAllSkins } from '../../../../skins';
import type { WindowControlStyle } from '../../../../interfaces';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import SkinCard from './SkinCard';

const SkinsSettings: FC = () => {
  const { t } = useTranslation('settings');
  const activeSkinId = useSettingsStore(state => state.activeSkinId);
  const setActiveSkin = useSettingsStore(state => state.setActiveSkin);
  const windowControlStyle = useSettingsStore(state => state.windowControlStyle);
  const setWindowControlStyle = useSettingsStore(state => state.setWindowControlStyle);

  const skins = getAllSkins();

  // Normalize: null activeSkinId means 'default' skin is active
  const effectiveActiveSkinId = activeSkinId ?? 'default';

  const handleSkinSelect = useCallback(
    (skinId: string) => {
      setActiveSkin(skinId === 'default' ? null : skinId);
    },
    [setActiveSkin],
  );

  const handleWindowControlStyleChange = useCallback(
    (value: string) => {
      setWindowControlStyle(value as WindowControlStyle);
    },
    [setWindowControlStyle],
  );

  return (
    <SettingsSection title={t('skins.title')} description={t('skins.description')}>
      <Stack gap="md">
        {/* Window controls style selector */}
        <Stack gap="xs">
          <Text size="sm" fw={500}>
            {t('skins.windowControls.label')}
          </Text>
          <Text size="xs" c="dimmed">
            {t('skins.windowControls.description')}
          </Text>
          <SegmentedControl
            value={windowControlStyle}
            onChange={handleWindowControlStyleChange}
            data={[
              { value: 'classic', label: t('skins.windowControls.styles.classic') },
              { value: 'macos', label: t('skins.windowControls.styles.macos') },
              { value: 'win93', label: 'Win93' },
              { value: 'winxd', label: 'WinXD' },
            ]}
            fullWidth
          />
        </Stack>

        {/* Color skin selector */}
        <SimpleGrid cols={3} spacing="sm" data-testid="skin-cards-grid">
          {skins.map(skin => (
            <SkinCard
              key={skin.id}
              skin={skin}
              isActive={effectiveActiveSkinId === skin.id}
              onClick={() => handleSkinSelect(skin.id)}
            />
          ))}
        </SimpleGrid>
      </Stack>
    </SettingsSection>
  );
};

export default SkinsSettings;
