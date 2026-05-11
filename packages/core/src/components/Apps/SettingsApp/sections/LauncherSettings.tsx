import { type FC, useCallback, useDeferredValue, useEffect, useState } from 'react';
import { ScrollArea, SimpleGrid, TextInput, Tooltip, UnstyledButton } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../../../stores/settingsStore';
import AppIcon from '../../../Shared/AppIcon';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import classes from '../SettingsApp.module.css';

const LauncherSettings: FC = () => {
  const { t } = useTranslation('settings');
  const launcherIcon = useSettingsStore(state => state.launcherIcon);
  const setLauncherIcon = useSettingsStore(state => state.setLauncherIcon);
  const [allIconNames, setAllIconNames] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    import('react-icons/fc').then(mod => {
      const names = Object.keys(mod)
        .filter(k => k.startsWith('Fc'))
        .sort();
      setAllIconNames(names);
    });
  }, []);

  const filtered = deferredSearch
    ? allIconNames.filter(n => n.toLowerCase().includes(deferredSearch.toLowerCase()))
    : allIconNames;

  const handleSelect = useCallback(
    (name: string) => {
      setLauncherIcon(name);
    },
    [setLauncherIcon],
  );

  return (
    <SettingsSection title={t('launcher.iconTitle')} description={`Selected: ${launcherIcon}`}>
      <TextInput
        placeholder={t('launcher.searchPlaceholder')}
        value={search}
        onChange={e => setSearch(e.currentTarget.value)}
        aria-label={t('launcher.searchLabel')}
      />
      <ScrollArea className={classes.iconGridScroll}>
        <SimpleGrid cols={8} spacing={4}>
          {filtered.map(name => (
            <Tooltip key={name} label={name} withArrow openDelay={400}>
              <UnstyledButton
                onClick={() => handleSelect(name)}
                aria-label={name}
                aria-pressed={name === launcherIcon}
                style={{
                  padding: 6,
                  borderRadius: 6,
                  background:
                    name === launcherIcon ? 'var(--mantine-primary-color-light)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon fcIcon={name} size={24} />
              </UnstyledButton>
            </Tooltip>
          ))}
        </SimpleGrid>
      </ScrollArea>
    </SettingsSection>
  );
};

export default LauncherSettings;
