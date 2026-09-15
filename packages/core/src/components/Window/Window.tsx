import {
  createElement,
  type FC,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useState,
  Suspense,
} from 'react';
import { createPortal } from 'react-dom';
import { Rnd } from 'react-rnd';
import { motion, useAnimationControls } from 'framer-motion';
import { Group, Text, ActionIcon } from '@mantine/core';
import { useShallow } from 'zustand/react/shallow';
import { useTranslation } from 'react-i18next';
import { useDesktopStore } from '../../stores/desktopStore';
import { useCustomAppStore } from '../../stores/customAppStore';
import { useCloseModalStore } from '../../stores/closeModalStore';
import { useWindowButtonRegistry } from '../../hooks/useWindowButtonRegistry';
import { useAnimationDuration } from '../../hooks/useAnimationDuration';
import { useAppName } from '../../hooks/useAppName';
import { getCloseInterceptor } from '../../hooks/useCloseInterceptor';
import { useTheme } from '../Theme/useTheme';
import { useWindowControls } from '../Theme/useSkin';
import { defaultWindowControls } from '../Shared/WindowControlStyles';
import { useHasOnboarding, useOnboardingSteps } from '../../hooks/useHasOnboarding';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { useOpenApp } from '../../hooks/useOpenApp';
import { OnboardingTourRenderer } from '../OnboardingTour';
import { PickSelectorOverlay } from './PickSelectorOverlay';
import { usePickSelectorStore } from '../../stores/pickSelectorStore';
import { isDev } from '../../utils/getRuntime';
import {
  detectSnapZone,
  getSnapGeometry,
  readPointerPosition,
  type SnapZone,
} from '../../domain/windowSnapping';
import { minimizeVariant, restoreVariant, maximizeTransition } from '../../constants/Animations';
import { APPS } from '../../constants/apps';
import AppIcon from '../Shared/AppIcon';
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
    snapWindow,
    restoreSnappedWindow,
  } = useDesktopStore(
    useShallow(state => ({
      focusWindow: state.focusWindow,
      closeWindow: state.closeWindow,
      minimizeWindow: state.minimizeWindow,
      maximizeWindow: state.maximizeWindow,
      restoreWindow: state.restoreWindow,
      moveWindow: state.moveWindow,
      resizeWindow: state.resizeWindow,
      snapWindow: state.snapWindow,
      restoreSnappedWindow: state.restoreSnappedWindow,
    })),
  );
  const viewportWidth = useDesktopStore(state => state.viewportWidth);
  const viewportHeight = useDesktopStore(state => state.viewportHeight);
  const [snapZone, setSnapZone] = useState<SnapZone | null>(null);
  // Mirror of `snapZone` read by the drag-stop handler: the state update from the
  // last `onDrag` may not have re-rendered before `onDragStop` runs, so the handler
  // would otherwise see a stale (null) zone and move instead of snapping.
  const snapZoneRef = useRef<SnapZone | null>(null);

  const theme = useTheme();
  const windowColor = theme.colors.window;
  const isOpen = useCloseModalStore(state => state.isOpen);
  const modalWindowId = useCloseModalStore(state => state.windowId);
  const onSave = useCloseModalStore(state => state.onSave);
  const onDiscard = useCloseModalStore(state => state.onDiscard);
  const closeModal = useCloseModalStore(state => state.closeModal);
  const { windowVariants: animVariants, easeIn } = useAnimationDuration();
  const windowControls = useWindowControls();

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
  const { getRect, minimizeRequest, consumeMinimizeRequest } = useWindowButtonRegistry();
  const controls = useAnimationControls();
  const prevStateRef = useRef(win.state);
  const openApp = useOpenApp();
  const hasOnboarding = useHasOnboarding(win.content);
  const onboardingSteps = useOnboardingSteps(win.content);
  const steps = onboardingSteps ?? [];
  const [tourStarted, setTourStarted] = useState(false);
  const pickState = usePickSelectorStore();
  const isPicking = pickState.active && pickState.parentAppId === win.content;

  const handleStartTour = useCallback(() => {
    setTourStarted(true);
  }, []);

  // Check if the editor window is already open
  const editorWindow = useDesktopStore(
    useCallback(s => s.windows.find(w => w.content === 'onboarding-editor'), []),
  );

  const handleToggleEditor = useCallback(() => {
    if (editorWindow) {
      closeWindow(editorWindow.id);
    } else {
      openApp('onboarding-editor', {
        parentId: win.id,
        contentData: { appId: win.content, steps: onboardingSteps },
      });
    }
  }, [editorWindow, closeWindow, openApp, win.id, win.content, onboardingSteps]);

  useEffect(() => {
    controls.start('visible');
  }, [controls]);

  // Listen for auto-start tour requests (e.g. triggered by notification click)
  const autoStartTour = useOnboardingStore(s => s.autoStartTour);
  const consumeAutoStartTour = useOnboardingStore(s => s.consumeAutoStartTour);
  useEffect(() => {
    if (autoStartTour === win.content && steps.length > 0 && !tourStarted) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to Zustand store
      setTourStarted(true);
      consumeAutoStartTour();
    }
  }, [autoStartTour, win.content, steps.length, tourStarted, consumeAutoStartTour]);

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

  const handleMinimize = useCallback(async () => {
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
  }, [
    getRect,
    win.id,
    win.x,
    win.y,
    win.width,
    win.height,
    controls,
    animVariants,
    easeIn,
    minimizeWindow,
  ]);

  // Listen for minimize requests from taskbar
  useEffect(() => {
    if (minimizeRequest === win.id) {
      handleMinimize();
      consumeMinimizeRequest();
    }
  }, [minimizeRequest, win.id, handleMinimize, consumeMinimizeRequest]);

  /** Dragging a snapped or maximized window brings it back to its previous size. */
  const handleDragStart = useCallback(() => {
    restoreSnappedWindow(win.id);
  }, [restoreSnappedWindow, win.id]);

  const handleDrag = useCallback(
    (event: unknown, _data: unknown) => {
      const pointer = readPointerPosition(event);
      const zone = pointer
        ? detectSnapZone(pointer.x, pointer.y, { width: viewportWidth, height: viewportHeight })
        : null;
      snapZoneRef.current = zone;
      setSnapZone(zone);
    },
    [viewportWidth, viewportHeight],
  );

  const handleDragStop = useCallback(
    (_event: unknown, data: { x: number; y: number }) => {
      const zone = snapZoneRef.current;
      if (zone) {
        snapWindow(win.id, zone);
      } else {
        moveWindow(win.id, data.x, data.y);
      }
      snapZoneRef.current = null;
      setSnapZone(null);
    },
    [snapWindow, moveWindow, win.id],
  );

  if (!win.isOpen) return null;

  const isMinimized = win.state === 'minimized';
  const isMaximized = win.state === 'maximized';
  const canMaximize = win.canMaximize !== false;
  const isModalOpenForThisWindow = isOpen && modalWindowId === win.id;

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

  const snapPreview = snapZone
    ? getSnapGeometry(snapZone, { width: viewportWidth, height: viewportHeight })
    : null;

  return (
    <>
      <Rnd
        position={isMaximized ? { x: 0, y: 0 } : { x: win.x, y: win.y }}
        size={
          isMaximized ? { width: '100%', height: '100%' } : { width: win.width, height: win.height }
        }
        minWidth={win.minWidth ?? 0}
        minHeight={win.minHeight ?? 0}
        style={{
          zIndex: win.zIndex,
          visibility: isMinimized ? 'hidden' : 'visible',
          pointerEvents: isMinimized ? 'none' : 'auto',
        }}
        dragHandleClassName={classes.dragHandle}
        disableDragging={isMinimized}
        enableResizing={!isMaximized && !isMinimized}
        onMouseDown={() => focusWindow(win.id)}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragStop={handleDragStop}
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
          <div className={`${classes.titleBar} ${classes.dragHandle}`}>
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
            {hasOnboarding && (
              <Group gap={4} wrap="nowrap" mr="xs">
                <ActionIcon
                  variant="subtle"
                  size="sm"
                  onClick={handleStartTour}
                  title="Tour"
                  aria-label="Start tour"
                >
                  🎯
                </ActionIcon>
                {isDev() && (
                  <ActionIcon
                    variant="subtle"
                    size="sm"
                    onClick={handleToggleEditor}
                    title={editorWindow ? 'Close Editor' : 'Edit Tour'}
                    aria-label="Toggle tour editor"
                  >
                    ✏️
                  </ActionIcon>
                )}
              </Group>
            )}
            <Group gap={2} wrap="nowrap" className={classes.windowButtons}>
              {(windowControls?.minimize ?? defaultWindowControls.minimize)({
                onClick: handleMinimize,
              })}
              {canMaximize &&
                (windowControls?.maximize ?? defaultWindowControls.maximize)({
                  onClick: () => (isMaximized ? restoreWindow(win.id) : maximizeWindow(win.id)),
                  isMaximized,
                })}
              {(windowControls?.close ?? defaultWindowControls.close)({
                onClick: handleClose,
              })}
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
          {tourStarted && steps.length > 0 && (
            <OnboardingTourRenderer
              appId={win.content}
              steps={steps}
              autoStart
              onComplete={() => setTourStarted(false)}
              onSkip={() => setTourStarted(false)}
            />
          )}
          {isPicking && <PickSelectorOverlay appId={win.content} />}
        </motion.div>
      </Rnd>
      {snapPreview &&
        createPortal(
          // Portalled to the body: react-rnd transforms its subtree, which would
          // otherwise re-anchor a fixed overlay to the dragged window.
          <div
            data-testid="snap-preview"
            data-snap-zone={snapZone}
            aria-label={t('window.snapPreview')}
            style={{
              position: 'fixed',
              left: snapPreview.x,
              top: snapPreview.y,
              width: snapPreview.width,
              height: snapPreview.height,
              zIndex: 1_000_000,
              pointerEvents: 'none',
              background: 'var(--color-surface-active)',
              border: '2px solid var(--color-surface-border-strong)',
              borderRadius: 'var(--radius-md)',
            }}
          />,
          document.body,
        )}
    </>
  );
};

export default Window;
