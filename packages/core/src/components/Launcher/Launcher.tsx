import { type FC, useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Text, TextInput, Tooltip, Popover, Modal, Portal } from '@mantine/core';
import { useTranslation, Trans } from 'react-i18next';
import { useDesktopStore, resetDesktopState } from '../../stores/desktopStore';
import { useUserStore } from '../../stores/userStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useAnimationDuration } from '../../hooks/useAnimationDuration';
import { useFcIconElement } from '../../hooks/useDynamicIcon';
import { useOpenApp } from '../../hooks/useOpenApp';
import { useAppName } from '../../hooks/useAppName';
import { useSearchFilter } from '../../hooks/useSearchFilter';
import { useContextMenu } from '../../hooks/useContextMenu';
import { useTheme } from '../Theme/useTheme';
import AppIcon from '../Shared/AppIcon';
import { APPS, type AppEntry } from '../../constants/apps';
import { APP_ID_TO_TRANSLATION_KEY } from '../../constants/appIds';
import type { CustomAppManifest } from '../../constants/customApps';
import { CUSTOM_APPS_FOLDER_ID } from '../../constants/launcherFolders';
import type { LauncherProps } from '../../interfaces';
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
  isSelected: boolean;
  isPinned: boolean;
  onPin: (appId: string) => void;
  onUnpin: (appId: string) => void;
  openContextAppId: string | null;
  onOpenContextMenu: (appId: string | null) => void;
}

const AppButton: FC<AppButtonProps> = ({
  app,
  onOpen,
  isSelected,
  isPinned,
  onPin,
  onUnpin,
  openContextAppId,
  onOpenContextMenu,
}) => {
  const translatedName = useAppName(app.id);
  const { position, open, close, ref } = useContextMenu();
  const isMyContextOpen = openContextAppId === app.id;

  // Close when another context opens
  useEffect(() => {
    if (openContextAppId && openContextAppId !== app.id) {
      close();
    }
  }, [openContextAppId, app.id, close]);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      open(e);
      onOpenContextMenu(app.id);
    },
    [open, app.id, onOpenContextMenu],
  );

  return (
    <>
      <button
        key={app.id}
        className={classes.appButton}
        onClick={() => onOpen(app.id)}
        onContextMenu={handleContextMenu}
        role="menuitem"
        aria-label={translatedName}
        aria-selected={isSelected}
        data-selected={isSelected || undefined}
      >
        <span className={classes.appIcon}>
          <AppIcon
            fcIcon={app.fcIcon}
            iconUrl={app.iconUrl}
            fallback={app.icon}
            color={app.iconColor}
          />
        </span>
        <span className={classes.appName}>
          <Text size="sm">{translatedName}</Text>
        </span>
      </button>
      {isMyContextOpen && (
        <Portal>
          <div
            ref={ref}
            data-context-menu="true"
            style={{
              position: 'fixed',
              left: position.x,
              top: position.y,
              zIndex: 999999,
              padding: 4,
              minWidth: 140,
              background: 'var(--mantine-color-body)',
              border: '1px solid var(--color-surface-border)',
              borderRadius: 6,
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            {isPinned ? (
              <button
                className={classes.contextMenuItem}
                onClick={() => {
                  onUnpin(app.id);
                  close();
                  onOpenContextMenu(null);
                }}
              >
                Unpin App
              </button>
            ) : (
              <button
                className={classes.contextMenuItem}
                onClick={() => {
                  onPin(app.id);
                  close();
                  onOpenContextMenu(null);
                }}
              >
                Pin App
              </button>
            )}
          </div>
        </Portal>
      )}
    </>
  );
};

interface PinnedIconProps {
  appId: string;
  app: LauncherApp;
  translatedName: string;
  onUnpin: (appId: string) => void;
  onOpen: (appId: string) => void;
  closeLauncher: () => void;
  openContextAppId: string | null;
  onOpenContextMenu: (appId: string | null) => void;
}

const PinnedIcon: FC<PinnedIconProps> = ({
  appId,
  app,
  translatedName,
  onUnpin,
  onOpen,
  closeLauncher,
  openContextAppId,
  onOpenContextMenu,
}) => {
  const { position, open, close, ref } = useContextMenu();
  const isMyContextOpen = openContextAppId === appId;

  // Close when another context opens
  useEffect(() => {
    if (openContextAppId && openContextAppId !== appId) {
      close();
    }
  }, [openContextAppId, appId, close]);

  const openContextMenu = useCallback(
    (e: React.MouseEvent) => {
      open(e);
      onOpenContextMenu(appId);
    },
    [open, appId, onOpenContextMenu],
  );

  // Force-close tooltip when context menu opens by toggling a key on the Tooltip
  const [tooltipKey, setTooltipKey] = useState(0);
  const handlePinnedContextMenu = useCallback(
    (e: React.MouseEvent) => {
      setTooltipKey(k => k + 1);
      openContextMenu(e);
    },
    [openContextMenu],
  );

  return (
    <>
      <Tooltip
        key={tooltipKey}
        label={translatedName}
        position="right"
        withArrow
        openDelay={400}
        disabled={isMyContextOpen}
        withinPortal={false}
      >
        <button
          className={classes.pinnedIcon}
          onClick={() => {
            onOpen(appId);
            closeLauncher();
          }}
          onContextMenu={handlePinnedContextMenu}
          aria-label={translatedName}
        >
          <AppIcon
            fcIcon={app.fcIcon}
            iconUrl={app.iconUrl}
            fallback={app.icon}
            color={app.iconColor}
            size={16}
          />
        </button>
      </Tooltip>
      {isMyContextOpen && (
        <Portal>
          <div
            ref={ref}
            data-context-menu="true"
            style={{
              position: 'fixed',
              left: position.x,
              top: position.y,
              zIndex: 999999,
              padding: 4,
              minWidth: 140,
              background: 'var(--mantine-color-body)',
              border: '1px solid var(--color-surface-border)',
              borderRadius: 6,
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            <button
              className={classes.contextMenuItem}
              onClick={() => {
                onUnpin(appId);
                close();
                onOpenContextMenu(null);
              }}
            >
              Unpin App
            </button>
          </div>
        </Portal>
      )}
    </>
  );
};

interface VisibleItem {
  kind: 'app';
  app: LauncherApp;
}

const ALL_CATEGORY = '__all__';

const Launcher: FC<LauncherProps> = ({ fcIcon = 'FcDebian', onContextMenu }) => {
  const { t } = useTranslation('common');
  const { t: tApps } = useTranslation('apps');
  const theme = useTheme();
  const accentColor = theme.colors.accent;
  const taskbarBackground = theme.colors.taskbar;
  const icon = useFcIconElement(fcIcon, { size: 22, style: { display: 'block' } });
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY);
  const openApp = useOpenApp();
  const launcherFolders = useDesktopStore(state => state.launcherFolders);
  const customApps = useDesktopStore(state => state.customApps);
  const pinnedApps = useDesktopStore(state => state.pinnedApps);
  const pinApp = useDesktopStore(state => state.pinApp);
  const unpinApp = useDesktopStore(state => state.unpinApp);
  const currentUser = useUserStore(state => state.currentUser);
  const setCurrentUser = useUserStore(state => state.setCurrentUser);
  const multiUserEnvironment = useSettingsStore(state => state.multiUserEnvironment);
  const { panelVariants, duration } = useAnimationDuration();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [userPopoverOpened, setUserPopoverOpened] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [openContextAppId, setOpenContextAppId] = useState<string | null>(null);
  const [openPinnedContextId, setOpenPinnedContextId] = useState<string | null>(null);

  // Ensure only one context menu is open at a time
  const handleOpenContextMenu = useCallback((appId: string | null) => {
    setOpenContextAppId(appId);
    if (appId !== null) setOpenPinnedContextId(null);
  }, []);
  const handleOpenPinnedContextMenu = useCallback((appId: string | null) => {
    setOpenPinnedContextId(appId);
    if (appId !== null) setOpenContextAppId(null);
  }, []);

  const allApps = useMemo(
    () =>
      [...APPS].filter(a => a.id !== 'filter-panel').sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );

  const allAppsMap = useMemo(() => new Map(allApps.map(a => [a.id, a])), [allApps]);
  const allLauncherApps = useMemo(() => allApps.map(toLauncherApp), [allApps]);

  // Get translated name for fuzzy search (multilingual)
  const getSearchableText = useCallback(
    (app: AppEntry | CustomAppManifest) => {
      const translationKey = APP_ID_TO_TRANSLATION_KEY[app.id] ?? app.id;
      const translatedName = tApps(`names.${translationKey}`, app.name);
      return [app.id, app.name, translatedName];
    },
    [tApps],
  );

  const filteredApps = useSearchFilter(allApps, searchQuery, getSearchableText);

  // Precompute translated names for pinned apps (avoid calling hooks inside .map)
  const pinnedAppNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const appId of pinnedApps) {
      const app = allAppsMap.get(appId);
      if (app) {
        const translationKey = APP_ID_TO_TRANSLATION_KEY[app.id] ?? app.id;
        map.set(appId, tApps(`names.${translationKey}`, app.name));
      }
    }
    return map;
  }, [pinnedApps, allAppsMap, tApps]);

  // Get apps for a specific folder, or all apps
  const getAppsForFolder = useCallback(
    (folderId: string | null): LauncherApp[] => {
      if (folderId === null || folderId === ALL_CATEGORY) {
        return allLauncherApps;
      }

      if (folderId === CUSTOM_APPS_FOLDER_ID) {
        return customApps.map(toLauncherApp);
      }

      const folder = launcherFolders.find(f => f.id === folderId);
      if (!folder) return [];

      return folder.appIds
        .map(appId => allAppsMap.get(appId) ?? customApps.find(a => a.id === appId))
        .filter((a): a is AppEntry | CustomAppManifest => a !== undefined)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(toLauncherApp);
    },
    [allLauncherApps, allAppsMap, customApps, launcherFolders],
  );

  // Pre-compute folder apps map so categoryChips and allVisibleItems don't each recompute
  const folderAppsMap = useMemo(() => {
    const map = new Map<string, LauncherApp[]>();
    for (const folder of launcherFolders) {
      map.set(folder.id, getAppsForFolder(folder.id));
    }
    return map;
  }, [launcherFolders, getAppsForFolder]);

  // Build flat list for keyboard nav
  const allVisibleItems = useMemo((): VisibleItem[] => {
    const items: VisibleItem[] = [];

    if (searchQuery.trim()) {
      // In search mode, show all fuzzy-matched apps as flat list
      for (const app of filteredApps) {
        items.push({ kind: 'app', app: toLauncherApp(app) });
      }
    } else if (activeCategory === ALL_CATEGORY) {
      // Show all apps flat in alphabetical order
      for (const app of allLauncherApps) {
        items.push({ kind: 'app', app });
      }
    } else {
      // Show only apps in active category
      const apps = folderAppsMap.get(activeCategory) ?? [];
      for (const app of apps) {
        items.push({ kind: 'app', app });
      }
    }

    return items;
  }, [searchQuery, activeCategory, allLauncherApps, filteredApps, folderAppsMap]);

  // Refs for stable handleKeyDown (avoids listener churn on every arrow key)
  const selectedIndexRef = useRef(selectedIndex);
  const allVisibleItemsRef = useRef(allVisibleItems);
  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
    allVisibleItemsRef.current = allVisibleItems;
  }, [selectedIndex, allVisibleItems]);

  const selectedAppId =
    selectedIndex >= 0 && selectedIndex < allVisibleItems.length
      ? allVisibleItems[selectedIndex].app.id
      : null;

  // Reset selection when search or category changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- legitimate: reset keyboard selection when filtered list changes
    setSelectedIndex(-1);
  }, [searchQuery, activeCategory]);

  // Reset state when launcher closes
  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- legitimate: reset state when launcher closes
      setSelectedIndex(-1);
      setActiveCategory(ALL_CATEGORY);
    }
  }, [open]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex < 0 || !scrollContainerRef.current) return;
    const selectedEl = scrollContainerRef.current.querySelector(
      '[aria-selected="true"]',
    ) as HTMLElement | null;
    if (selectedEl) {
      selectedEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
      // Don't close if clicking on a context menu (rendered via Portal)
      const target = e.target as HTMLElement;
      if (target.closest('[data-context-menu="true"]')) return;
      setOpen(false);
      setSearchQuery('');
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setSearchQuery('');
        return;
      }

      if (!open) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => {
          const max = allVisibleItemsRef.current.length - 1;
          if (prev >= max) return 0;
          return prev + 1;
        });
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => {
          if (prev <= 0) return allVisibleItemsRef.current.length - 1;
          return prev - 1;
        });
        return;
      }

      const idx = selectedIndexRef.current;
      const items = allVisibleItemsRef.current;
      if (e.key === 'Enter' && idx >= 0 && idx < items.length) {
        e.preventDefault();
        const item = items[idx];
        openApp(item.app.id);
        setOpen(false);
        setSearchQuery('');
      }
    },
    [open, openApp],
  );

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

  const handleLogout = useCallback(() => {
    setCurrentUser(null);
    resetDesktopState();
    setOpen(false);
    setSearchQuery('');
  }, [setCurrentUser]);

  const handleUserOptions = useCallback(() => {
    setConfirmLogout(false);
    setOpen(false);
    setSearchQuery('');
    // Open Settings app and navigate to Users section
    openApp('settings', { contentData: { initialSection: 'users' } });
  }, [openApp]);

  const searchIcon = useFcIconElement('FcSearch', { size: 16 });

  const handleTriggerClick = useCallback(() => {
    if (open) {
      setOpen(false);
      setSearchQuery('');
    } else {
      setOpen(true);
    }
  }, [open]);

  // Global keyboard shortcut: Ctrl+Space to toggle launcher
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        setOpen(prev => {
          if (prev) {
            setSearchQuery('');
          }
          return !prev;
        });
      }
    };
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Build category chips from launcher folders
  const categoryChips = useMemo(() => {
    const chips: { id: string; name: string }[] = [{ id: ALL_CATEGORY, name: 'All' }];

    for (const folder of launcherFolders) {
      if (folder.id === CUSTOM_APPS_FOLDER_ID && customApps.length === 0) continue;
      // Show chip if folder has appIds (even if apps aren't registered yet)
      // or if resolved apps are non-empty
      const apps = folderAppsMap.get(folder.id) ?? [];
      if (apps.length > 0 || folder.appIds.length > 0 || folder.isPredefined) {
        chips.push({ id: folder.id, name: folder.name });
      }
    }

    return chips;
  }, [launcherFolders, customApps, folderAppsMap]);

  return (
    <div ref={rootRef}>
      <Tooltip label="Ctrl+Space" position="right" withArrow openDelay={600}>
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
      </Tooltip>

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
            <div className={classes.sidebar}>
              <div className={classes.sidebarContent}>
                <div className={classes.sidebarBottom}>
                  <div className={classes.sidebarLabel}>
                    {currentUser?.name?.toUpperCase() ?? 'FDE DESKTOP'}
                  </div>
                  {pinnedApps.length > 0 && (
                    <AnimatePresence mode="popLayout">
                      <motion.div
                        key="pinned-section"
                        className={classes.pinnedSection}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration, ease: 'easeInOut' }}
                      >
                        {pinnedApps.map(appId => {
                          const app = allAppsMap.get(appId);
                          if (!app) return null;
                          const translatedName = pinnedAppNames.get(appId) ?? app.name;
                          return (
                            <PinnedIcon
                              key={appId}
                              appId={appId}
                              app={app}
                              translatedName={translatedName}
                              onUnpin={unpinApp}
                              onOpen={openApp}
                              closeLauncher={() => {
                                setOpen(false);
                                setSearchQuery('');
                              }}
                              openContextAppId={openPinnedContextId}
                              onOpenContextMenu={handleOpenPinnedContextMenu}
                            />
                          );
                        })}
                      </motion.div>
                    </AnimatePresence>
                  )}
                  <Popover
                    opened={userPopoverOpened}
                    onChange={setUserPopoverOpened}
                    position="right"
                    withArrow
                    shadow="md"
                    offset={8}
                    zIndex={10000}
                    withinPortal={false}
                  >
                    <Popover.Target>
                      <button
                        className={classes.userAvatarBtn}
                        onClick={() => setUserPopoverOpened(o => !o)}
                        aria-label="Menú de usuario"
                      >
                        <div className={classes.userAvatar} style={{ background: accentColor }}>
                          {currentUser?.name?.charAt(0)?.toUpperCase() ?? '?'}
                        </div>
                      </button>
                    </Popover.Target>
                    <Popover.Dropdown className={classes.popoverDropdown}>
                      <div className={classes.userName}>
                        {currentUser?.name ?? 'Usuario'}
                        {currentUser?.isAdmin && <span className={classes.adminBadge}>Admin</span>}
                      </div>
                      <button
                        className={classes.logoutButton}
                        onClick={() => {
                          setUserPopoverOpened(false);
                          if (multiUserEnvironment) {
                            setConfirmLogout(true);
                          } else {
                            // Single-user: go directly to Settings → Users
                            openApp('settings', { contentData: { initialSection: 'users' } });
                          }
                        }}
                      >
                        {multiUserEnvironment ? (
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
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                          </svg>
                        ) : (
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
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                          </svg>
                        )}
                        <span>
                          {multiUserEnvironment ? t('launcher.logout') : t('launcher.userOptions')}
                        </span>
                      </button>
                    </Popover.Dropdown>
                  </Popover>
                </div>
              </div>
            </div>

            <Modal
              opened={confirmLogout}
              onClose={() => setConfirmLogout(false)}
              title={multiUserEnvironment ? t('launcher.logout') : t('launcher.userOptions')}
              centered
              size="sm"
              styles={{
                header: { padding: '12px 16px 0' },
                body: { padding: '8px 16px 16px' },
              }}
            >
              <Text size="sm" mb="md" component="div">
                {multiUserEnvironment ? (
                  <Trans
                    i18nKey="launcher.confirmLogoutMessage"
                    t={t}
                    values={{ name: currentUser?.name }}
                    components={{ strong: <strong /> }}
                  />
                ) : (
                  <Trans
                    i18nKey="launcher.confirmUserOptionsMessage"
                    t={t}
                    values={{ name: currentUser?.name }}
                    components={{ strong: <strong /> }}
                  />
                )}
              </Text>
              <div className={classes.modalActions}>
                <button className={classes.modalCancelBtn} onClick={() => setConfirmLogout(false)}>
                  {t('actions.cancel')}
                </button>
                <button
                  className={classes.modalConfirmBtn}
                  onClick={() => {
                    setConfirmLogout(false);
                    if (multiUserEnvironment) {
                      handleLogout();
                    } else {
                      handleUserOptions();
                    }
                  }}
                >
                  {multiUserEnvironment ? t('launcher.logout') : t('launcher.userOptions')}
                </button>
              </div>
            </Modal>

            <div className={classes.mainContent}>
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

              {!searchQuery && categoryChips.length > 1 && (
                <div className={classes.chips}>
                  {categoryChips.map(chip => (
                    <button
                      key={chip.id}
                      className={`${classes.chip} ${activeCategory === chip.id ? classes.chipActive : ''}`}
                      onClick={() => setActiveCategory(chip.id)}
                    >
                      {chip.name}
                    </button>
                  ))}
                </div>
              )}

              <div className={classes.scrollContainer} ref={scrollContainerRef}>
                {allVisibleItems.map(item => (
                  <AppButton
                    key={item.app.id}
                    app={item.app}
                    onOpen={handleOpen}
                    isSelected={item.app.id === selectedAppId}
                    isPinned={pinnedApps.includes(item.app.id)}
                    onPin={pinApp}
                    onUnpin={unpinApp}
                    openContextAppId={openContextAppId}
                    onOpenContextMenu={handleOpenContextMenu}
                  />
                ))}

                {searchQuery && allVisibleItems.length === 0 && (
                  <div className={classes.noResults}>
                    <p>
                      No apps match <strong>&ldquo;{searchQuery}&rdquo;</strong>
                    </p>
                    <p className={classes.suggestionText}>Try:</p>
                    <div className={classes.suggestions}>
                      <button className={classes.suggestionBtn} onClick={() => setSearchQuery('')}>
                        Browse all →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className={classes.footer}>
                <span>
                  <kbd className={classes.footerKbd}>↑↓</kbd> Navigate{' '}
                  <kbd className={classes.footerKbd}>Enter</kbd> Open{' '}
                  <kbd className={classes.footerKbd}>Esc</kbd> Close
                </span>
                <span>{allVisibleItems.length} apps</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Launcher;
