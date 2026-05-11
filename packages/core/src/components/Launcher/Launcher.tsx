import { type FC, useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Text, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '../../stores/desktopStore';
import { useAnimationDuration } from '../../hooks/useAnimationDuration';
import { useFcIconElement } from '../../hooks/useDynamicIcon';
import { useOpenApp } from '../../hooks/useOpenApp';
import { useFolderName } from '../../hooks/useFolderName';
import { useAppName } from '../../hooks/useAppName';
import { useSearchFilter } from '../../hooks/useSearchFilter';
import { useCollapsible } from '../../hooks/useCollapsible';
import { useTheme } from '../Theme/useTheme';
import AppIcon from '../Shared/AppIcon';
import CollapsibleSection from '../Shared/CollapsibleSection';
import { APPS, type AppEntry } from '../../constants/apps';
import type { CustomAppManifest } from '../../constants/customApps';
import { CUSTOM_APPS_FOLDER_ID } from '../../constants/launcherFolders';
import type { LauncherProps } from '../../interfaces';
import type { LauncherFolder } from '../../domain';
import classes from './Launcher.module.css';

interface LauncherApp {
  id: string;
  name: string;
  fcIcon?: string;
  icon?: string;
  iconUrl?: string;
  iconColor?: string;
}

function toLauncherApp(app: AppEntry | CustomAppManifest): LauncherApp {
  const icon = app.icon;
  const fcIcon = 'fcIcon' in app ? app.fcIcon : undefined;

  const isIconPrefix = icon?.startsWith('Fc') || icon?.startsWith('Fi') || icon?.startsWith('Vsc');

  return {
    id: app.id,
    name: app.name,
    fcIcon: fcIcon ?? (isIconPrefix ? icon : undefined),
    icon: isIconPrefix ? undefined : icon,
    iconUrl: 'iconUrl' in app ? app.iconUrl : undefined,
    iconColor: 'iconColor' in app ? app.iconColor : undefined,
  };
}

interface AppButtonProps {
  app: LauncherApp;
  onOpen: (appId: string) => void;
}

const AppButton: FC<AppButtonProps> = ({ app, onOpen }) => {
  const translatedName = useAppName(app.id);

  return (
    <button
      key={app.id}
      className={classes.appButton}
      onClick={() => onOpen(app.id)}
      role="menuitem"
      aria-label={translatedName}
    >
      <span className={classes.appIcon}>
        <AppIcon
          fcIcon={app.fcIcon}
          iconUrl={app.iconUrl}
          fallback={app.icon}
          color={app.iconColor}
        />
      </span>
      <Text size="sm">{translatedName}</Text>
    </button>
  );
};

interface FolderSectionProps {
  folder: LauncherFolder;
  isExpanded: boolean;
  apps: LauncherApp[];
  onToggle: () => void;
  onOpen: (appId: string) => void;
}

const FolderSection: FC<FolderSectionProps> = ({ folder, isExpanded, apps, onToggle, onOpen }) => {
  const folderName = useFolderName(folder);

  return (
    <CollapsibleSection
      key={folder.id}
      title={folderName}
      fcIcon={folder.fcIcon}
      expanded={isExpanded}
      onToggle={onToggle}
    >
      {apps.map(app => (
        <AppButton key={app.id} app={app} onOpen={onOpen} />
      ))}
    </CollapsibleSection>
  );
};

const Launcher: FC<LauncherProps> = ({ fcIcon = 'FcDebian', onContextMenu }) => {
  const { t } = useTranslation('common');
  const theme = useTheme();
  const accentColor = theme.colors.accent;
  const taskbarBackground = theme.colors.taskbar;
  const icon = useFcIconElement(fcIcon, { size: 22, style: { display: 'block' } });
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const openApp = useOpenApp();
  const launcherFolders = useDesktopStore(state => state.launcherFolders);
  const customApps = useDesktopStore(state => state.customApps);
  const { panelVariants } = useAnimationDuration();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { expanded, toggle, reset } = useCollapsible(new Set());

  const allApps = useMemo(() => [...APPS].sort((a, b) => a.name.localeCompare(b.name)), []);

  const appsInFolders = useMemo(() => {
    return new Set(launcherFolders.flatMap(f => f.appIds));
  }, [launcherFolders]);

  const appsWithoutFolder = useMemo(() => {
    return allApps.filter(app => !appsInFolders.has(app.id));
  }, [allApps, appsInFolders]);

  const filteredAppsWithoutFolder = useSearchFilter(appsWithoutFolder, searchQuery, app => [
    app.id,
    app.name,
  ]);

  const filteredFolders = useMemo(() => {
    const validFolders = launcherFolders
      .map(folder => ({
        ...folder,
        appIds: folder.appIds.filter(appId => {
          if (folder.id === CUSTOM_APPS_FOLDER_ID) return true;
          const isInApps = allApps.some(a => a.id === appId);
          const isInCustomApps = customApps.some(a => a.id === appId);
          return isInApps || isInCustomApps;
        }),
      }))
      .filter(folder => {
        if (folder.id === CUSTOM_APPS_FOLDER_ID) {
          return customApps.length > 0;
        }
        return folder.appIds.length > 0;
      });

    if (!searchQuery.trim()) {
      return [...validFolders].sort((a, b) => {
        if (a.isPredefined !== b.isPredefined) {
          return a.isPredefined ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
    }

    const query = searchQuery.toLowerCase();
    return validFolders
      .map(folder => ({
        ...folder,
        appIds: folder.appIds.filter(appId => {
          const app = allApps.find(a => a.id === appId) ?? customApps.find(a => a.id === appId);
          return (
            app && (app.id.toLowerCase().includes(query) || app.name.toLowerCase().includes(query))
          );
        }),
      }))
      .filter(folder => folder.appIds.length > 0)
      .sort((a, b) => {
        if (a.isPredefined !== b.isPredefined) {
          return a.isPredefined ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
  }, [launcherFolders, searchQuery, allApps, customApps]);

  const filteredCustomApps = useMemo(() => {
    if (!searchQuery.trim()) return customApps;
    const query = searchQuery.toLowerCase();
    return customApps.filter(
      app => app.id.toLowerCase().includes(query) || app.name.toLowerCase().includes(query),
    );
  }, [customApps, searchQuery]);

  useEffect(() => {
    if (searchQuery.trim() && open) {
      const folderIdsWithMatches = filteredFolders.map(f => f.id);
      folderIdsWithMatches.forEach(id => {
        if (!expanded.has(id)) {
          toggle(id);
        }
      });
      if (filteredCustomApps.length > 0 && !expanded.has(CUSTOM_APPS_FOLDER_ID)) {
        toggle(CUSTOM_APPS_FOLDER_ID);
      }
    }
  }, [searchQuery, filteredFolders, filteredCustomApps, open, expanded, toggle]);

  useEffect(() => {
    if (!open) {
      reset();
    }
  }, [open, reset]);

  // Defined before the effect that references them — avoids TDZ in vitest
  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
      setOpen(false);
      setSearchQuery('');
    }
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      setSearchQuery('');
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, handleMouseDown, handleKeyDown]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (open) {
      setOpen(false);
      setSearchQuery('');
      return;
    }

    onContextMenu?.(e);
  };

  useEffect(() => {
    if (open && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [open]);

  const handleOpen = useCallback(
    (appId: string) => {
      openApp(appId);
      setOpen(false);
      setSearchQuery('');
    },
    [openApp],
  );

  const handleToggleFolder = useCallback(
    (folderId: string) => {
      toggle(folderId);
    },
    [toggle],
  );

  const searchIcon = useFcIconElement('FcSearch', { size: 16 });

  const handleTriggerClick = useCallback(() => {
    if (open) {
      setOpen(false);
      setSearchQuery('');
    } else {
      setOpen(true);
    }
  }, [open]);

  return (
    <div ref={rootRef}>
      <button
        className={classes.trigger}
        style={{ backgroundColor: accentColor }}
        onClick={handleTriggerClick}
        onContextMenu={handleContextMenu}
        aria-label={t('common:launcher.ariaLabel')}
        aria-expanded={open}
      >
        {icon}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className={classes.panel}
            style={{ background: taskbarBackground }}
            role="menu"
            aria-label={t('common:launcher.appLauncherLabel')}
            initial={panelVariants.initial}
            animate={panelVariants.animate}
            exit={panelVariants.exit}
          >
            <div className={classes.searchContainer}>
              <TextInput
                ref={searchInputRef}
                placeholder={t('common:launcher.searchPlaceholder')}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                leftSection={searchIcon}
                size="xs"
                classNames={{ input: classes.searchInput }}
                aria-label={t('common:launcher.searchLabel')}
              />
            </div>

            <div className={classes.scrollContainer}>
              {filteredFolders.map(folder => {
                const isExpanded = expanded.has(folder.id);

                if (folder.id === CUSTOM_APPS_FOLDER_ID) {
                  if (filteredCustomApps.length === 0) {
                    return null;
                  }
                  const customAppsForFolder = filteredCustomApps.map(toLauncherApp);
                  return (
                    <FolderSection
                      key={folder.id}
                      folder={folder}
                      isExpanded={isExpanded}
                      apps={customAppsForFolder}
                      onToggle={() => handleToggleFolder(folder.id)}
                      onOpen={handleOpen}
                    />
                  );
                }

                const apps = folder.appIds
                  .map(appId => allApps.find(a => a.id === appId))
                  .filter((app): app is AppEntry => app !== undefined)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map(toLauncherApp);

                return (
                  <FolderSection
                    key={folder.id}
                    folder={folder}
                    isExpanded={isExpanded}
                    apps={apps}
                    onToggle={() => handleToggleFolder(folder.id)}
                    onOpen={handleOpen}
                  />
                );
              })}

              {filteredAppsWithoutFolder.length > 0 && (
                <div className={classes.appsSection}>
                  {filteredAppsWithoutFolder.map(app => (
                    <AppButton key={app.id} app={toLauncherApp(app)} onOpen={handleOpen} />
                  ))}
                </div>
              )}

              {searchQuery &&
                filteredAppsWithoutFolder.length === 0 &&
                filteredFolders.length === 0 &&
                filteredCustomApps.length === 0 && (
                  <Text size="sm" c="dimmed" ta="center" mt="md">
                    No apps found
                  </Text>
                )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Launcher;
