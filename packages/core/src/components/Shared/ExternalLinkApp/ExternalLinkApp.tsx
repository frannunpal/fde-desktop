import { type FC, useEffect, useRef } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import { useFiIconElement } from '../../../hooks/useDynamicIcon';
import classes from './ExternalLinkApp.module.css';

export interface ExternalLinkAppConfig {
  icon: string;
  iconColor: string;
  title: string;
  url: string;
  buttonLabel: string;
  description?: string;
}

const ExternalLinkApp: FC<WindowContentProps & { config: ExternalLinkAppConfig }> = ({
  notifyReady,
  window: win,
  config,
}) => {
  const hasNotified = useRef(false);

  const defaultDescription = `${config.title} blocks embedding in iframes for security reasons.`;

  useEffect(() => {
    if (hasNotified.current) return;
    hasNotified.current = true;
    notifyReady?.({
      ...(win?.contentData ?? {}),
      openInBrowser: () => {
        globalThis.window.open(config.url, '_blank', 'noopener,noreferrer');
      },
    });
  }, [notifyReady, win, config.url]);

  const handleOpenInBrowser = () => {
    globalThis.window.open(config.url, '_blank', 'noopener,noreferrer');
  };

  const IconComponent = useFiIconElement(config.icon, { size: 48, color: config.iconColor });
  const ButtonIcon = useFiIconElement(config.icon, { size: 16, color: config.iconColor });

  return (
    <Center className={classes.container}>
      <Stack align="center" gap="md">
        {IconComponent}
        <Text size="lg" fw={500}>
          {config.title}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {config.description ?? defaultDescription}
          <br />
          Click below to go to my {config.title} profile.
        </Text>
        <Button leftSection={ButtonIcon} onClick={handleOpenInBrowser}>
          {config.buttonLabel}
        </Button>
      </Stack>
    </Center>
  );
};

export default ExternalLinkApp;
