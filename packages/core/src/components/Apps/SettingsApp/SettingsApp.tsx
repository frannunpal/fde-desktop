import { type FC, useCallback, useState, useRef, useEffect } from 'react';
import { Button, Card, SimpleGrid, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { getVersionString } from '../../../constants/version';
import AppIcon from '../../Shared/AppIcon';
import {
  useSettingsStore,
  pauseSettingsPersist,
  resumeSettingsPersist,
} from '../../../stores/settingsStore';
import { useDesktopStore } from '../../../stores/desktopStore';
import { useCloseInterceptor } from '../../../hooks/useCloseInterceptor';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import type { WindowControlStyle } from '../../../interfaces';
import { SETTINGS_SECTIONS, type SettingsSection } from './sections/sectionRegistry';
import WallpaperSettings from './sections/WallpaperSettings';
import SkinsSettings from './sections/SkinsSettings';
import AppearanceSettings from './sections/AppearanceSettings';
import LauncherSettings from './sections/LauncherSettings';
import FontSettings from './sections/FontSettings';
import LanguageSettings from './sections/LanguageSettings';
import SoundSettings from './sections/SoundSettings';
import UsersSettings from './sections/UsersSettings';
import ResetSettings from './sections/ResetSettings';
import { useSettingsAppStore } from './settingsAppStore';
import { useUserStore } from '../../../stores/userStore';
import classes from './SettingsApp.module.css';

type SectionId = SettingsSection['id'];

const SECTION_COMPONENTS: Record<SectionId, FC> = {
  wallpaper: WallpaperSettings,
  skins: SkinsSettings,
  appearance: AppearanceSettings,
  launcher: LauncherSettings,
  font: FontSettings,
  language: LanguageSettings,
  sound: SoundSettings,
  users: UsersSettings,
  reset: ResetSettings,
};

interface SettingsSnapshot {
  wallpaper: string | null;
  wallpaperModule: string;
  themeMode: 'light' | 'dark';
  font: string;
  fontSize: number;
  launcherIcon: string;
  customThemeColors: { desktop: string; taskbar: string; window: string; accent: string } | null;
  animationDuration: number;
  activeSkinId: string | null;
  windowControlStyle: WindowControlStyle;
}

function buildSnapshot(
  wallpaper: string | null,
  wallpaperModule: string,
  themeMode: 'light' | 'dark',
  font: string,
  fontSize: number,
  launcherIcon: string,
  customThemeColors: { desktop: string; taskbar: string; window: string; accent: string } | null,
  animationDuration: number,
  activeSkinId: string | null,
  windowControlStyle: WindowControlStyle,
): SettingsSnapshot {
  return {
    wallpaper,
    wallpaperModule,
    themeMode,
    font,
    fontSize,
    launcherIcon,
    customThemeColors,
    animationDuration,
    activeSkinId,
    windowControlStyle,
  };
}

const SettingsApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const { t } = useTranslation('settings');
  const currentUser = useUserStore(state => state.currentUser);
  const isAdmin = currentUser?.isAdmin ?? false;

  const [activeSectionId, setActiveSectionId] = useState<SectionId | null>(() => {
    const initial = (window?.contentData?.initialSection as SectionId) ?? null;
    // Block non-admins from accessing users section directly
    if (initial === 'users' && !isAdmin) return null;
    return initial;
  });
  const [isDirty, setIsDirty] = useState(false);

  const windows = useDesktopStore(state => state.windows);
  const windowId = window?.id ?? windows.find(w => w.content === 'settings')?.id;

  // Filter sections: only show "users" if admin
  const visibleSections = SETTINGS_SECTIONS.filter(s => s.id !== 'users' || isAdmin);

  const wallpaper = useSettingsStore(state => state.wallpaper);
  const wallpaperModule = useSettingsStore(state => state.wallpaperModule);
  const theme = useSettingsStore(state => state.theme);
  const font = useSettingsStore(state => state.font);
  const fontSize = useSettingsStore(state => state.fontSize);
  const launcherIcon = useSettingsStore(state => state.launcherIcon);
  const customThemeColors = useSettingsStore(state => state.customThemeColors);
  const animationDuration = useSettingsStore(state => state.animationDuration);
  const activeSkinId = useSettingsStore(state => state.activeSkinId);
  const windowControlStyle = useSettingsStore(state => state.windowControlStyle);
  const setWallpaper = useSettingsStore(state => state.setWallpaper);
  const setWallpaperModule = useSettingsStore(state => state.setWallpaperModule);
  const setFont = useSettingsStore(state => state.setFont);
  const setFontSize = useSettingsStore(state => state.setFontSize);
  const setLauncherIcon = useSettingsStore(state => state.setLauncherIcon);
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const setCustomThemeColors = useSettingsStore(state => state.setCustomThemeColors);
  const setThemeAutomatic = useSettingsStore(state => state.setThemeAutomatic);
  const setAnimationDuration = useSettingsStore(state => state.setAnimationDuration);
  const setActiveSkin = useSettingsStore(state => state.setActiveSkin);
  const setWindowControlStyle = useSettingsStore(state => state.setWindowControlStyle);

  const snapshotRef = useRef<SettingsSnapshot | null>(null);

  useEffect(() => {
    pauseSettingsPersist();
  }, []);

  useEffect(() => {
    if (snapshotRef.current !== null) return;
    snapshotRef.current = buildSnapshot(
      wallpaper,
      wallpaperModule,
      theme.mode,
      font,
      fontSize,
      launcherIcon,
      customThemeColors,
      animationDuration,
      activeSkinId,
      windowControlStyle,
    );
  }, [
    wallpaper,
    wallpaperModule,
    theme.mode,
    font,
    fontSize,
    launcherIcon,
    customThemeColors,
    animationDuration,
    activeSkinId,
    windowControlStyle,
  ]);

  useEffect(() => {
    if (!snapshotRef.current) return;

    const current = buildSnapshot(
      wallpaper,
      wallpaperModule,
      theme.mode,
      font,
      fontSize,
      launcherIcon,
      customThemeColors,
      animationDuration,
      activeSkinId,
      windowControlStyle,
    );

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
    activeSkinId,
    windowControlStyle,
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
    setActiveSkin(snapshot.activeSkinId);
    setWindowControlStyle(snapshot.windowControlStyle);
    if (snapshot.customThemeColors) {
      setCustomThemeColors(snapshot.customThemeColors);
    } else {
      setCustomThemeColors(null);
      setThemeAutomatic();
    }
    setThemeMode(snapshot.themeMode);
    setIsDirty(false);
    resumeSettingsPersist();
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
    setActiveSkin,
    setWindowControlStyle,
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
    const s = useSettingsStore.getState();
    const current = buildSnapshot(
      s.wallpaper,
      s.wallpaperModule,
      s.theme.mode,
      s.font,
      s.fontSize,
      s.launcherIcon,
      s.customThemeColors,
      s.animationDuration,
      s.activeSkinId,
      s.windowControlStyle,
    );
    return JSON.stringify(current) !== JSON.stringify(snapshotRef.current);
  }, []);

  useCloseInterceptor({
    isDirtyGetter,
    windowId,
    onDiscard: revertToSnapshot,
    onSave: () => {
      snapshotRef.current = buildSnapshot(
        wallpaper,
        wallpaperModule,
        theme.mode,
        font,
        fontSize,
        launcherIcon,
        customThemeColors,
        animationDuration,
        activeSkinId,
        windowControlStyle,
      );
      setIsDirty(false);
      resumeSettingsPersist();
    },
  });

  const handleSelectSection = useCallback((id: SectionId) => {
    setActiveSectionId(id);
  }, []);

  const handleShowAll = useCallback(() => {
    setActiveSectionId(null);
  }, []);

  const handleContactMe = useCallback(() => {
    globalThis.location.href = `mailto:frannunpal@gmail.com`;
  }, []);

  const ActiveSection = activeSectionId ? SECTION_COMPONENTS[activeSectionId] : null;

  return (
    <div className={classes.root}>
      <aside className={classes.sidebar}>
        <nav aria-label={t('sectionsLabel')}>
          <button
            className={classes.navItem}
            data-active={activeSectionId === null || undefined}
            onClick={handleShowAll}
            aria-label={t('allLabel')}
            aria-current={activeSectionId === null ? 'page' : undefined}
          >
            <AppIcon fcIcon="FcList" size={16} />
            <Text size="xs" ml={6} truncate>
              {t('all')}
            </Text>
          </button>
          {visibleSections.map(section => (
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
          <div className={classes.sectionScroll}>
            <ActiveSection />
          </div>
        ) : (
          <div className={classes.overviewLayout}>
            <div className={classes.overviewScroll}>
              <Text fw={500} mb="md" size="sm" c="dimmed">
                {t('all')}
              </Text>
              <SimpleGrid cols={2} spacing="sm">
                {visibleSections.map(section => (
                  <Card
                    key={section.id}
                    withBorder
                    padding="sm"
                    radius="md"
                    className={classes.sectionCard}
                    onClick={() => handleSelectSection(section.id)}
                    role="button"
                    aria-label={`Open ${section.label} settings`}
                  >
                    <div className={classes.sectionCardInner}>
                      <AppIcon fcIcon={section.fcIcon} size={24} />
                      <div>
                        <Text size="sm" fw={500} lh={1.2}>
                          {t(`sections.${section.id}.label`)}
                        </Text>
                        <Text size="xs" c="dimmed" lh={1.3}>
                          {t(`sections.${section.id}.description`)}
                        </Text>
                      </div>
                    </div>
                  </Card>
                ))}
              </SimpleGrid>
            </div>
            <div className={classes.overviewFooter}>
              <Button
                gradient={{ from: 'blue', to: 'cyan', deg: 90 }}
                onClick={handleContactMe}
                fullWidth
              >
                FDE: Fran Desktop Environment
              </Button>
              <Text size="xs" c="dimmed" ta="center" className={classes.versionFooter}>
                {getVersionString()}
              </Text>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
export default SettingsApp;
