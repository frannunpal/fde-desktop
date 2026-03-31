import { createElement, type FC, useEffect, useMemo, useRef, useCallback, Suspense } from 'react';
import { Rnd } from 'react-rnd';
import { motion, useAnimationControls } from 'framer-motion';
import { ActionIcon, Group, Modal, Text, Button } from '@mantine/core';
import VscIcon from '@presentation/Components/Shared/VscIcon/VscIcon';
import { useShallow } from 'zustand/react/shallow';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '@presentation/Store/desktopStore';
import { useCloseModalStore } from '@presentation/Store/closeModalStore';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useWindowButtonRegistry } from '@presentation/Hooks/useWindowButtonRegistry';
import { useAnimationDuration } from '@presentation/Hooks/useAnimationDuration';
import { useAppName } from '@presentation/Hooks/useAppName';
import type { WindowProps } from '@/Shared/Interfaces/IComponentProps';
import type { WindowEntity } from '@/Shared/Interfaces/WindowEntity';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import { minimizeVariant, restoreVariant, maximizeTransition } from '@shared/Constants/Animations';
import { APPS } from '@shared/Constants/apps';
import AppMenuBar from '@presentation/Components/AppMenuBar/AppMenuBar';
import AppLoading from '@presentation/Components/Shared/AppLoading/AppLoading';
import { CustomAppLoader } from '@presentation/Components/Shared/CustomAppLoader';
import { useCustomAppStore } from '@presentation/Store/customAppStore';
import classes from './Window.module.css';
import {
  getAppComponent,
  getMenuBarBuilder,
  getMenuBarComponent,
  isLazyApp,
  getAppName,
} from './helperRegistry';
import './AppRegistry'; // Initialize registry (side-effect import)
import DynamicMenuBarRenderer from './DynamicMenuBarRenderer';
import { AppReadyProvider } from './AppReadyContext';
import { useAppReady } from './useAppReady';
import { getCloseInterceptor } from '@presentation/Hooks/useCloseInterceptor';

// ── Inner component (rendered inside AppReadyProvider) ────────────────────────
// Reads notifyReady and getContentData from the AppReadyContext, so the app
// component can push contentData updates without mutating its props.

interface WindowContentAreaProps {
  win: WindowEntity;
  isFocused: boolean;
  focusWindow: (id: string) => void;
}

const WindowContentArea: FC<WindowContentAreaProps> = ({ win, isFocused, focusWindow }) => {
  const { notifyReady, getContentData } = useAppReady();

  const appComponent = useMemo(() => getAppComponent(win.content), [win.content]);
  const buildMenuBar = useMemo(() => getMenuBarBuilder(win.content), [win.content]);
  const MenuBarComp = useMemo(() => getMenuBarComponent(win.content), [win.content]);
  const lazy = useMemo(() => isLazyApp(win.content), [win.content]);
  const appName = useMemo(() => getAppName(win.content), [win.content]);
  const isCustomApp = useCustomAppStore(state => win.content in state.registeredApps);

  const closeWindow = useDesktopStore(s => s.closeWindow);

  const appContentData = getContentData() ?? win.contentData;
  const winWithContentData = { ...win, contentData: appContentData };
  const computedMenuBar = buildMenuBar ? buildMenuBar(winWithContentData) : undefined;

  if (isCustomApp) {
    return <CustomAppLoader appId={win.content} windowIcon={win.icon} notifyReady={notifyReady} />;
  }

  const content = lazy ? (
    <Suspense fallback={<AppLoading message={appName ? `Loading ${appName}...` : undefined} />}>
      {createElement(appComponent, { window: win, notifyReady })}
    </Suspense>
  ) : (
    createElement(appComponent, { window: win, notifyReady })
  );

  return (
    <>
      {MenuBarComp ? (
        <Suspense fallback={null}>
          <DynamicMenuBarRenderer
            component={MenuBarComp}
            windowId={win.id}
            contentData={appContentData}
            onExit={() => closeWindow(win.id)}
          />
        </Suspense>
      ) : computedMenuBar && computedMenuBar.length > 0 ? (
        <AppMenuBar elements={computedMenuBar} />
      ) : null}
      <div className={classes.content}>
        {!isFocused && (
          <div
            data-testid="focus-overlay"
            className={classes.focusOverlay}
            onMouseDown={e => {
              e.stopPropagation();
              focusWindow(win.id);
            }}
          />
        )}
        {content}
      </div>
    </>
  );
};

// ── Outer Window component ────────────────────────────────────────────────────

const Window: FC<WindowProps> = ({ window: winProp }) => {
  const { t } = useTranslation('window');
  const winFromStore = useDesktopStore(state => state.windows.find(w => w.id === winProp.id));
  const win = winFromStore ?? winProp;
  const translatedTitle = useAppName(win.content);
  const {
    focusWindow,
    closeWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    moveWindow,
    resizeWindow,
  } = useDesktopStore(
    useShallow(state => ({
      focusWindow: state.focusWindow,
      closeWindow: state.closeWindow,
      minimizeWindow: state.minimizeWindow,
      maximizeWindow: state.maximizeWindow,
      restoreWindow: state.restoreWindow,
      moveWindow: state.moveWindow,
      resizeWindow: state.resizeWindow,
    })),
  );

  const windowColor = useSettingsStore(state => state.theme.window);
  const isOpen = useCloseModalStore(state => state.isOpen);
  const modalWindowId = useCloseModalStore(state => state.windowId);
  const onSave = useCloseModalStore(state => state.onSave);
  const onDiscard = useCloseModalStore(state => state.onDiscard);
  const closeModal = useCloseModalStore(state => state.closeModal);
  const { windowVariants, easeIn } = useAnimationDuration();

  // A window is focused when it has the highest zIndex within its own group
  // (normal windows vs alwaysOnTop windows), ignoring minimized windows.
  // Read this window's zIndex from the store (not the prop) to avoid stale comparisons
  // after focusWindow updates state but before the parent re-renders.
  const isFocused = useDesktopStore(state => {
    const thisWindow = state.windows.find(w => w.id === win.id);
    if (!thisWindow) return true;
    const isAlwaysOnTop = thisWindow.alwaysOnTop ?? false;
    const visibleInGroup = state.windows.filter(
      w => w.isOpen && w.state !== 'minimized' && (w.alwaysOnTop ?? false) === isAlwaysOnTop,
    );
    if (visibleInGroup.length === 0) return true;
    return Math.max(...visibleInGroup.map(w => w.zIndex)) === thisWindow.zIndex;
  });
  const { getRect } = useWindowButtonRegistry();
  const controls = useAnimationControls();
  const prevStateRef = useRef(win.state);

  // On mount: play open animation
  useEffect(() => {
    controls.start('visible');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When restoring from minimized: animate from taskbar button back to window position
  useEffect(() => {
    if (prevStateRef.current === 'minimized' && win.state !== 'minimized') {
      const rect = getRect(win.id);
      if (rect) {
        const winCenterX = win.x + win.width / 2;
        const winCenterY = win.y + win.height / 2;
        const btnCenterX = rect.left + rect.width / 2;
        const btnCenterY = rect.top + rect.height / 2;
        controls.start(restoreVariant(btnCenterX - winCenterX, btnCenterY - winCenterY));
      } else {
        controls.set({ x: 0, y: 0, scale: 1, opacity: 1 });
        controls.start('visible');
      }
    }
    prevStateRef.current = win.state;
  }, [win.state, controls, getRect, win.id, win.x, win.y, win.width, win.height]);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const app = APPS.find(a => a.id === win.content);
      if (!app?.hasContextMenu) {
        e.stopPropagation();
      }
    },
    [win.content],
  );

  if (!win.isOpen) return null;

  const isMinimized = win.state === 'minimized';
  const isMaximized = win.state === 'maximized';
  const canMaximize = win.canMaximize !== false;
  const isModalOpenForThisWindow = isOpen && modalWindowId === win.id;

  const handleMinimize = async () => {
    const rect = getRect(win.id);
    if (rect) {
      const winCenterX = win.x + win.width / 2;
      const winCenterY = win.y + win.height / 2;
      const btnCenterX = rect.left + rect.width / 2;
      const btnCenterY = rect.top + rect.height / 2;
      await controls.start(minimizeVariant(btnCenterX - winCenterX, btnCenterY - winCenterY));
    } else {
      await controls.start({ ...windowVariants.exit, transition: easeIn });
    }
    minimizeWindow(win.id);
  };

  const handleClose = async () => {
    const closeInterceptor = getCloseInterceptor(win.id);
    if (closeInterceptor && !closeInterceptor()) {
      return;
    }
    await controls.start({ ...windowVariants.exit, transition: easeIn });
    closeWindow(win.id);
  };

  const handleModalSave = () => {
    onSave?.();
    closeModal();
  };

  const handleModalDiscard = () => {
    onDiscard?.();
    closeModal();
    const activeWindowId = win.id;
    if (activeWindowId) {
      closeWindow(activeWindowId);
    }
  };

  const handleModalCancel = () => {
    closeModal();
  };

  return (
    <>
      <Rnd
        position={isMaximized ? { x: 0, y: 0 } : { x: win.x, y: win.y }}
        size={
          isMaximized
            ? { width: '100vw', height: '100vh' }
            : { width: win.width, height: win.height }
        }
        minWidth={win.minWidth ?? 0}
        minHeight={win.minHeight ?? 0}
        style={{
          zIndex: win.zIndex,
          visibility: isMinimized ? 'hidden' : 'visible',
          pointerEvents: isMinimized ? 'none' : 'auto',
        }}
        dragHandleClassName={classes.titleBar}
        disableDragging={isMaximized || isMinimized}
        enableResizing={!isMaximized && !isMinimized}
        onMouseDown={() => focusWindow(win.id)}
        onDragStop={(_e, data) => moveWindow(win.id, data.x, data.y)}
        onResizeStop={(_e, _dir, _ref, _delta, position) => {
          resizeWindow(win.id, _ref.offsetWidth, _ref.offsetHeight);
          moveWindow(win.id, position.x, position.y);
        }}
      >
        <motion.div
          className={classes.root}
          data-testid={`window-${win.content}`}
          style={{ background: windowColor }}
          variants={windowVariants}
          initial="hidden"
          animate={controls}
          exit="exit"
          layout
          transition={maximizeTransition}
          onContextMenu={handleContextMenu}
        >
          <div className={classes.titleBar}>
            <AppIcon
              fcIcon={win.fcIcon}
              iconUrl={win.iconUrl}
              fallback={win.icon}
              size={14}
              color={win.iconColor}
            />
            <Text size="sm" fw={500} truncate className={classes.title}>
              {translatedTitle}
            </Text>
            <Group gap={2} wrap="nowrap" className={classes.windowButtons}>
              <ActionIcon
                size="lg"
                variant="subtle"
                aria-label={t('window.ariaLabels.minimize')}
                onClick={handleMinimize}
              >
                <VscIcon name="VscChromeMinimize" />
              </ActionIcon>
              {canMaximize && (
                <ActionIcon
                  size="lg"
                  variant="subtle"
                  aria-label={
                    isMaximized ? t('window.ariaLabels.restore') : t('window.ariaLabels.maximize')
                  }
                  onClick={() => (isMaximized ? restoreWindow(win.id) : maximizeWindow(win.id))}
                >
                  {isMaximized ? (
                    <VscIcon name="VscChromeRestore" />
                  ) : (
                    <VscIcon name="VscChromeMaximize" />
                  )}
                </ActionIcon>
              )}
              <ActionIcon
                size="lg"
                variant="subtle"
                color="red"
                aria-label={t('window.ariaLabels.close')}
                onClick={handleClose}
              >
                <VscIcon name="VscChromeClose" />
              </ActionIcon>
            </Group>
          </div>
          <AppReadyProvider>
            <WindowContentArea win={win} isFocused={isFocused} focusWindow={focusWindow} />
          </AppReadyProvider>
        </motion.div>
      </Rnd>
      <Modal
        opened={isModalOpenForThisWindow}
        onClose={handleModalCancel}
        title={t('unsavedModal.title')}
        centered
        withinPortal
      >
        <Text size="sm" mb="lg">
          {t('unsavedModal.message')}
        </Text>
        <Button variant="default" onClick={handleModalDiscard}>
          {t('unsavedModal.dontSave')}
        </Button>
        <Button onClick={handleModalSave} ml="sm">
          {t('unsavedModal.save')}
        </Button>
      </Modal>
    </>
  );
};

export default Window;
