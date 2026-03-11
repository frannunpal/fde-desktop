import { type FC, useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Text } from '@mantine/core';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { useAnimationDuration } from '@presentation/Hooks/useAnimationDuration';
import { APPS } from '@shared/Constants/apps';
import type { LauncherProps } from '@/Shared/Interfaces/IComponentProps';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import { useOpenApp } from '@presentation/Hooks/useOpenApp';
import { useAppName } from '@presentation/Hooks/useAppName';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import classes from './Launcher.module.css';

interface AppButtonProps {
  appId: string;
  app: (typeof APPS)[number];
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

const Launcher: FC<LauncherProps> = ({ fcIcon = 'FcDebian' }) => {
  const icon = useFcIconElement(fcIcon, { size: 22, style: { display: 'block' } });
  const [open, setOpen] = useState(false);
  const openApp = useOpenApp();
  const taskbar = useSettingsStore(state => state.theme.taskbar);
  const { panelVariants } = useAnimationDuration();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleOpen = useCallback(
    (appId: string) => {
      openApp(appId);
      setOpen(false);
    },
    [openApp],
  );

  const sortedApps = [...APPS].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div ref={rootRef}>
      <button
        className={classes.trigger}
        onClick={() => setOpen(o => !o)}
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
            {sortedApps.map(app => (
              <AppButton key={app.id} appId={app.id} app={app} onOpen={handleOpen} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Launcher;
