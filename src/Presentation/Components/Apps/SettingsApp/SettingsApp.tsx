import { type FC, useCallback, useState, useRef, useEffect } from 'react';
import { Button, Card, SimpleGrid, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { getVersionString } from '@shared/Constants/version';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useCloseInterceptor } from '@presentation/Hooks/useCloseInterceptor';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import { SETTINGS_SECTIONS, type SettingsSection } from './sections/sectionRegistry';
import WallpaperSettings from './sections/WallpaperSettings';
import AppearanceSettings from './sections/AppearanceSettings';
import LauncherSettings from './sections/LauncherSettings';
import FontSettings from './sections/FontSettings';
import LanguageSettings from './sections/LanguageSettings';
import ResetSettings from './sections/ResetSettings';
import { useSettingsAppStore } from './settingsAppStore';
import classes from './SettingsApp.module.css';
import { PROFILE } from '@/Shared/Constants/profileData';

type SectionId = SettingsSection['id'];

const SECTION_COMPONENTS: Record<SectionId, FC> = {
  wallpaper: WallpaperSettings,
  appearance: AppearanceSettings,
  launcher: LauncherSettings,
  font: FontSettings,
  language: LanguageSettings,
  reset: ResetSettings,
};

interface SettingsSnapshot {
  wallpaper: string | null;
  wallpaperModule: string;
  themeMode: 'light' | 'dark';
  font: string;
  fontSize: number;
  launcherIcon: string;
  customThemeColors: { taskbar: string; window: string; accent: string } | null;
  animationDuration: number;
}

const SettingsApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const { t } = useTranslation('settings');
  const [activeSectionId, setActiveSectionId] = useState<SectionId | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const windows = useDesktopStore(state => state.windows);
  const windowId = window?.id ?? windows.find(w => w.content === 'settings')?.id;

  const wallpaper = useSettingsStore(state => state.wallpaper);
  const wallpaperModule = useSettingsStore(state => state.wallpaperModule);
  const theme = useSettingsStore(state => state.theme);
  const font = useSettingsStore(state => state.font);
  const fontSize = useSettingsStore(state => state.fontSize);
  const launcherIcon = useSettingsStore(state => state.launcherIcon);
  const customThemeColors = useSettingsStore(state => state.customThemeColors);
  const animationDuration = useSettingsStore(state => state.animationDuration);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperModule = useSettingsStore(state => state.setWallpaperModule);
  const setFont = useSettingsStore(state => state.setFont);
  const setFontSize = useSettingsStore(state => state.setFontSize);
  const setLauncherIcon = useSettingsStore(state => state.setLauncherIcon);
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const setCustomThemeColors = useSettingsStore(state => state.setCustomThemeColors);
  const setThemeAutomatic = useSettingsStore(state => state.setThemeAutomatic);
  const setAnimationDuration = useSettingsStore(state => state.setAnimationDuration);

  const snapshotRef = useRef<SettingsSnapshot | null>(null);

  useEffect(() => {
    if (snapshotRef.current !== null) return;
    snapshotRef.current = {
      wallpaper,
      wallpaperModule,
      themeMode: theme.mode,
      font,
      fontSize,
      launcherIcon,
      customThemeColors,
      animationDuration,
    };
  }, [
    wallpaper,
    wallpaperModule,
    theme.mode,
    font,
    fontSize,
    launcherIcon,
    customThemeColors,
    animationDuration,
  ]);

  useEffect(() => {
    if (!snapshotRef.current) return;

    const current: SettingsSnapshot = {
      wallpaper,
      wallpaperModule,
      themeMode: theme.mode,
      font,
      fontSize,
      launcherIcon,
      customThemeColors,
      animationDuration,
    };

    const dirty = JSON.stringify(current) !== JSON.stringify(snapshotRef.current);
    setIsDirty(dirty);
  }, [
    wallpaper,
    wallpaperModule,
    theme.mode,
    font,
    fontSize,
    launcherIcon,
    customThemeColors,
    animationDuration,
  ]);

  const revertToSnapshot = useCallback(() => {
    const snapshot = snapshotRef.current;
    if (!snapshot) return;
    setWallpaper(snapshot.wallpaper);
    setWallpaperModule(snapshot.wallpaperModule);
    setFont(snapshot.font);
    setFontSize(snapshot.fontSize);
    setLauncherIcon(snapshot.launcherIcon);
    setAnimationDuration(snapshot.animationDuration);
    if (snapshot.customThemeColors) {
      setCustomThemeColors(snapshot.customThemeColors);
    } else {
      setCustomThemeColors(null);
      setThemeAutomatic();
    }
    setThemeMode(snapshot.themeMode);
    setIsDirty(false);
  }, [
    setWallpaper,
    setWallpaperModule,
    setFont,
    setFontSize,
    setLauncherIcon,
    setAnimationDuration,
    setThemeMode,
    setCustomThemeColors,
    setThemeAutomatic,
  ]);

  useEffect(() => {
    if (!windowId) return;
    useSettingsAppStore.getState().reset(windowId);
  }, [windowId]);

  useEffect(() => {
    if (!windowId) return;
    useSettingsAppStore.getState().setIsDirty(windowId, isDirty);
  }, [windowId, isDirty]);

  useEffect(() => {
    notifyReady?.({
      ...(window?.contentData ?? {}),
      discard: revertToSnapshot,
    });
  }, [window, notifyReady, revertToSnapshot]);

  const isDirtyGetter = useCallback(() => {
    if (!snapshotRef.current) return false;
    const current: SettingsSnapshot = {
      wallpaper: useSettingsStore.getState().wallpaper,
      wallpaperModule: useSettingsStore.getState().wallpaperModule,
      themeMode: useSettingsStore.getState().theme.mode,
      font: useSettingsStore.getState().font,
      fontSize: useSettingsStore.getState().fontSize,
      launcherIcon: useSettingsStore.getState().launcherIcon,
      customThemeColors: useSettingsStore.getState().customThemeColors,
      animationDuration: useSettingsStore.getState().animationDuration,
    };
    return JSON.stringify(current) !== JSON.stringify(snapshotRef.current);
  }, []);

  useCloseInterceptor({
    isDirtyGetter,
    windowId,
    onDiscard: revertToSnapshot,
    onSave: () => {},
  });

  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSectionId(id);
  }, []);

  const handleShowAll = useCallback(() => {
    setActiveSectionId(null);
  }, []);

  const handleContactMe = useCallback(() => {
    globalThis.location.href = `mailto:${PROFILE.email}`;
  }, []);

  const ActiveSection = activeSectionId ? SECTION_COMPONENTS[activeSectionId] : null;

  return (
    <div className={classes.root}>
      <aside className={classes.sidebar}>
        <nav aria-label="Settings sections">
          <button
            className={classes.navItem}
            data-active={activeSectionId === null || undefined}
            onClick={handleShowAll}
            aria-label="All Settings"
            aria-current={activeSectionId === null ? 'page' : undefined}
          >
            <AppIcon fcIcon="FcList" size={16} />
            <Text size="xs" ml={6} truncate>
              {t('all')}
            </Text>
          </button>
          {SETTINGS_SECTIONS.map(section => (
            <button
              key={section.id}
              className={classes.navItem}
              data-active={activeSectionId === section.id || undefined}
              onClick={() => handleSelectSection(section.id)}
              aria-label={section.label}
              aria-current={activeSectionId === section.id ? 'page' : undefined}
            >
              <AppIcon fcIcon={section.fcIcon} size={16} />
              <Text size="xs" ml={6} truncate>
                {t(`sections.${section.id}.label`)}
              </Text>
            </button>
          ))}
        </nav>
      </aside>

      <main className={classes.content}>
        {ActiveSection ? (
          <ActiveSection />
        ) : (
          <Stack className={classes.overviewPadding} h="100%" justify="space-between" gap={0}>
            <div>
              <Text fw={500} mb="md" size="sm" c="dimmed">
                {t('all')}
              </Text>
              <SimpleGrid cols={2} spacing="sm">
                {SETTINGS_SECTIONS.map(section => (
                  <Card
                    key={section.id}
                    withBorder
                    padding="md"
                    radius="md"
                    className={classes.sectionCard}
                    onClick={() => handleSelectSection(section.id)}
                    role="button"
                    aria-label={`Open ${section.label} settings`}
                  >
                    <Stack gap={6} align="flex-start">
                      <AppIcon fcIcon={section.fcIcon} size={28} />
                      <Text size="sm" fw={500}>
                        {t(`sections.${section.id}.label`)}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t(`sections.${section.id}.description`)}
                      </Text>
                    </Stack>
                  </Card>
                ))}
              </SimpleGrid>
            </div>
            <Button gradient={{ from: 'blue', to: 'cyan', deg: 90 }} onClick={handleContactMe}>
              FDE: Fran Desktop Environment
            </Button>
            <Text size="xs" c="dimmed" ta="center" className={classes.versionFooter}>
              {getVersionString()}
            </Text>
          </Stack>
        )}
      </main>
    </div>
  );
};
export default SettingsApp;
