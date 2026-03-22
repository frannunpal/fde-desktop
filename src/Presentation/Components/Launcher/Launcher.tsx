import { type FC, useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Text, TextInput } from '@mantine/core';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useAnimationDuration } from '@presentation/Hooks/useAnimationDuration';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { useOpenApp } from '@presentation/Hooks/useOpenApp';
import { useAppName } from '@presentation/Hooks/useAppName';
import { useFolderName } from '@presentation/Hooks/useFolderName';
import { useSearchFilter } from '@presentation/Hooks/useSearchFilter';
import { useCollapsible } from '@presentation/Hooks/useCollapsible';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import CollapsibleSection from '@presentation/Components/Shared/CollapsibleSection/CollapsibleSection';
import { APPS, type AppEntry } from '@shared/Constants/apps';
import { type DynamicAppManifest } from '@shared/Constants/dynamicApps';
import type { LauncherProps } from '@/Shared/Interfaces/IComponentProps';
import type { LauncherFolder } from '@domain/Entities/LauncherFolder';
import classes from './Launcher.module.css';

const CUSTOM_APPS_FOLDER_ID = 'launcher-folder-custom-apps';

interface AppButtonProps {
  appId: string;
  app: AppEntry;
  onOpen: (appId: string) => void;
}

const AppButton: FC<AppButtonProps> = ({ appId, app, onOpen }) => {
  const appName = useAppName(appId);
  return (
    <button
      key={app.id}
      className={classes.appButton}
      onClick={() => onOpen(app.id)}
      role="menuitem"
      aria-label={appName}
    >
      <span className={classes.appIcon}>
        <AppIcon
          fcIcon={app.fcIcon}
          iconUrl={app.iconUrl}
          fallback={app.icon}
          color={app.iconColor}
        />
      </span>
      <Text size="sm">{appName}</Text>
    </button>
  );
};

interface DynamicAppButtonProps {
  app: DynamicAppManifest;
  onOpen: (appId: string) => void;
}

const DynamicAppButton: FC<DynamicAppButtonProps> = ({ app, onOpen }) => {
  return (
    <button
      key={app.id}
      className={classes.appButton}
      onClick={() => onOpen(app.id)}
      role="menuitem"
      aria-label={app.name}
    >
      <span className={classes.appIcon}>
        <AppIcon fallback={app.icon} />
      </span>
      <Text size="sm">{app.name}</Text>
    </button>
  );
};

interface FolderSectionProps {
  folder: LauncherFolder;
  isExpanded: boolean;
  apps: AppEntry[];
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
        <AppButton key={app.id} appId={app.id} app={app} onOpen={onOpen} />
      ))}
    </CollapsibleSection>
  );
};

interface DynamicAppsFolderProps {
  isExpanded: boolean;
  apps: DynamicAppManifest[];
  onToggle: () => void;
  onOpen: (appId: string) => void;
}

const DynamicAppsFolder: FC<DynamicAppsFolderProps> = ({ isExpanded, apps, onToggle, onOpen }) => {
  return (
    <CollapsibleSection
      key={CUSTOM_APPS_FOLDER_ID}
      title="Custom Apps"
      fcIcon="FcExtension"
      expanded={isExpanded}
      onToggle={onToggle}
    >
      {apps.map(app => (
        <DynamicAppButton key={app.id} app={app} onOpen={onOpen} />
      ))}
    </CollapsibleSection>
  );
};

const Launcher: FC<LauncherProps> = ({ fcIcon = 'FcDebian', onContextMenu }) => {
  const icon = useFcIconElement(fcIcon, { size: 22, style: { display: 'block' } });
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const openApp = useOpenApp();
  const taskbar = useSettingsStore(state => state.theme.taskbar);
  const launcherFolders = useDesktopStore(state => state.launcherFolders);
  const dynamicApps = useDesktopStore(state => state.dynamicApps);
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

  const filteredAppsWithoutFolder = useSearchFilter(
    appsWithoutFolder,
    searchQuery,
    app => app.name,
  );

  const filteredFolders = useMemo(() => {
    if (!searchQuery.trim()) {
      return [...launcherFolders].sort((a, b) => {
        if (a.isPredefined !== b.isPredefined) {
          return a.isPredefined ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
    }

    const query = searchQuery.toLowerCase();
    return launcherFolders
      .map(folder => ({
        ...folder,
        appIds: folder.appIds.filter(appId => {
          const app = allApps.find(a => a.id === appId);
          return app?.name.toLowerCase().includes(query);
        }),
      }))
      .filter(folder => folder.appIds.length > 0)
      .sort((a, b) => {
        if (a.isPredefined !== b.isPredefined) {
          return a.isPredefined ? -1 : 1;
        }
        return a.name.localeCompare(b.name);
      });
  }, [launcherFolders, searchQuery, allApps]);

  const filteredDynamicApps = useMemo(() => {
    if (!searchQuery.trim()) return dynamicApps;
    const query = searchQuery.toLowerCase();
    return dynamicApps.filter(app => app.name.toLowerCase().includes(query));
  }, [dynamicApps, searchQuery]);

  useEffect(() => {
    if (searchQuery.trim() && open) {
      const folderIdsWithMatches = filteredFolders.map(f => f.id);
      folderIdsWithMatches.forEach(id => {
        if (!expanded.has(id)) {
          toggle(id);
        }
      });
      if (filteredDynamicApps.length > 0 && !expanded.has(CUSTOM_APPS_FOLDER_ID)) {
        toggle(CUSTOM_APPS_FOLDER_ID);
      }
    }
  }, [searchQuery, filteredFolders, filteredDynamicApps, open, expanded, toggle]);

  useEffect(() => {
    if (!open) {
      reset();
    }
  }, [open, reset]);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearchQuery('');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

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
        onClick={handleTriggerClick}
        onContextMenu={handleContextMenu}
        aria-label="Launcher"
        aria-expanded={open}
      >
        {icon}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className={classes.panel}
            style={{ background: taskbar }}
            role="menu"
            aria-label="App launcher"
            initial={panelVariants.initial}
            animate={panelVariants.animate}
            exit={panelVariants.exit}
          >
            <div className={classes.searchContainer}>
              <TextInput
                ref={searchInputRef}
                placeholder="Search apps..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                leftSection={searchIcon}
                size="xs"
                classNames={{ input: classes.searchInput }}
                aria-label="Search apps"
              />
            </div>

            <div className={classes.scrollContainer}>
              {filteredFolders.map(folder => {
                const isExpanded = expanded.has(folder.id);
                const apps = folder.appIds
                  .map(appId => allApps.find(a => a.id === appId))
                  .filter((app): app is AppEntry => app !== undefined)
                  .sort((a, b) => a.name.localeCompare(b.name));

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

              {dynamicApps.length > 0 && (
                <DynamicAppsFolder
                  isExpanded={expanded.has(CUSTOM_APPS_FOLDER_ID)}
                  apps={filteredDynamicApps}
                  onToggle={() => handleToggleFolder(CUSTOM_APPS_FOLDER_ID)}
                  onOpen={handleOpen}
                />
              )}

              {filteredAppsWithoutFolder.length > 0 && (
                <div className={classes.appsSection}>
                  {filteredAppsWithoutFolder.map(app => (
                    <AppButton key={app.id} appId={app.id} app={app} onOpen={handleOpen} />
                  ))}
                </div>
              )}

              {searchQuery &&
                filteredAppsWithoutFolder.length === 0 &&
                filteredFolders.length === 0 &&
                filteredDynamicApps.length === 0 && (
                  <Text size="sm" c="dimmed" ta="center" mt="md">
                    No apps found
                  </Text>
                )}

              {searchQuery &&
                filteredAppsWithoutFolder.length === 0 &&
                filteredFolders.length === 0 && (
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
