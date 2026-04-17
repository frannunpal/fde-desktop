import { createElement, type FC, useEffect, useMemo, useRef, useCallback, Suspense } from 'react';
import { Rnd } from 'react-rnd';
import { motion, useAnimationControls } from 'framer-motion';
import { ActionIcon, Group, Text } from '@mantine/core';
import { useShallow } from 'zustand/react/shallow';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '../../stores/desktopStore';
import { useCustomAppStore } from '../../stores/customAppStore';
import { useCloseModalStore } from '../../stores/closeModalStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useWindowButtonRegistry } from '../../hooks/useWindowButtonRegistry';
import { useAnimationDuration } from '../../hooks/useAnimationDuration';
import { useAppName } from '../../hooks/useAppName';
import { getCloseInterceptor } from '../../hooks/useCloseInterceptor';
import { minimizeVariant, restoreVariant, maximizeTransition } from '../../constants/Animations';
import { APPS } from '../../constants/apps';
import AppIcon from '../Shared/AppIcon';
import VscIcon from '../Shared/VscIcon';
import AppLoading from '../Shared/AppLoading';
import AppMenuBar from '../AppMenuBar/AppMenuBar';
import CustomAppLoader from '../Shared/CustomAppLoader/CustomAppLoader';
import {
  getAppComponent,
  getMenuBarBuilder,
  getMenuBarComponent,
  isLazyApp,
  getAppName,
} from './helperRegistry';
import { AppReadyProvider } from './AppReadyContext';
import { useAppReady } from './useAppReady';
import WindowDropOverlay from './WindowDropOverlay';
import UnsavedChangesModal from '../Shared/UnsavedChangesModal';
import type { WindowProps } from '../../interfaces/IComponentProps';
import type { WindowEntity } from '../../interfaces/WindowEntity';
import classes from './Window.module.css';

interface WindowContentAreaProps {
  win: WindowEntity;
  isFocused: boolean;
  focusWindow: (id: string) => void;
  isModalOpen: boolean;
  onModalCancel: () => void;
  onModalDiscard: () => void;
  onModalSave: () => void;
}

const WindowContentArea: FC<WindowContentAreaProps> = ({
  win,
  isFocused,
  focusWindow,
  isModalOpen,
  onModalCancel,
  onModalDiscard,
  onModalSave,
}) => {
  const { notifyReady, getContentData } = useAppReady();

  const isCustomApp = useCustomAppStore(state => win.content in state.registeredApps);

  const appComponent = useMemo(() => getAppComponent(win.content), [win.content]);
  const buildMenuBar = useMemo(() => getMenuBarBuilder(win.content), [win.content]);
  const MenuBarComp = useMemo(() => getMenuBarComponent(win.content), [win.content]);
  const lazy = useMemo(() => isLazyApp(win.content), [win.content]);
  const appName = useMemo(() => getAppName(win.content), [win.content]);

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
          {createElement(MenuBarComp, {
            windowId: win.id,
            contentData: appContentData,
            onExit: () => closeWindow(win.id),
          })}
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
        <WindowDropOverlay windowId={win.id} appId={win.content} />
        {content}
        <UnsavedChangesModal
          opened={isModalOpen}
          onCancel={onModalCancel}
          onDiscard={onModalDiscard}
          onSave={onModalSave}
        />
      </div>
    </>
  );
};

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

  const windowColor = useSettingsStore(state => state.theme.colors.window);
  const isOpen = useCloseModalStore(state => state.isOpen);
  const modalWindowId = useCloseModalStore(state => state.windowId);
  const onSave = useCloseModalStore(state => state.onSave);
  const onDiscard = useCloseModalStore(state => state.onDiscard);
  const closeModal = useCloseModalStore(state => state.closeModal);
  const { windowVariants: animVariants, easeIn } = useAnimationDuration();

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

  useEffect(() => {
    controls.start('visible');
  }, [controls]);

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
      await controls.start({ ...animVariants.exit, transition: easeIn });
    }
    minimizeWindow(win.id);
  };

  const handleClose = async () => {
    const closeInterceptor = getCloseInterceptor(win.id);
    if (closeInterceptor && !closeInterceptor()) {
      return;
    }
    await controls.start({ ...animVariants.exit, transition: easeIn });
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
          variants={animVariants}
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
            <WindowContentArea
              win={win}
              isFocused={isFocused}
              focusWindow={focusWindow}
              isModalOpen={isModalOpenForThisWindow}
              onModalCancel={handleModalCancel}
              onModalDiscard={handleModalDiscard}
              onModalSave={handleModalSave}
            />
          </AppReadyProvider>
        </motion.div>
      </Rnd>
  );
};

export default Window;
