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
      // 'default' means no override, use skin's style
      setWindowControlStyle(value === 'default' ? null : (value as WindowControlStyle));
    },
    [setWindowControlStyle],
  );

  return (
    <SettingsSection title={t('skins.title')} description={t('skins.description')}>
      <Stack gap="md">
        {/* Window controls style override */}
        <Stack gap="xs">
          <Text size="sm" fw={500}>
            {t('skins.windowControls.label')}
          </Text>
          <Text size="xs" c="dimmed">
            {t('skins.windowControls.description')}
          </Text>
          <SegmentedControl
            value={windowControlStyle ?? 'default'}
            onChange={handleWindowControlStyleChange}
            data={[
              { value: 'default', label: t('skins.windowControls.styles.default') },
              { value: 'macos', label: t('skins.windowControls.styles.macos') },
            ]}
            fullWidth
          />
        </Stack>

        {/* Skin selector */}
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
