import { type FC, useEffect, useRef } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import BiIcon from '@presentation/Components/Shared/BiIcon/BiIcon';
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

  return (
    <Center className={classes.container}>
      <Stack align="center" gap="md">
        <BiIcon name={config.icon} size={48} color={config.iconColor} />
        <Text size="lg" fw={500}>
          {config.title}
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          {config.description ?? defaultDescription}
          <br />
          Click below to go to my {config.title} profile.
        </Text>
        <Button
          leftSection={<BiIcon name={config.icon} size={16} color={config.iconColor} />}
          onClick={handleOpenInBrowser}
        >
          {config.buttonLabel}
        </Button>
      </Stack>
    </Center>
  );
};

export default ExternalLinkApp;
