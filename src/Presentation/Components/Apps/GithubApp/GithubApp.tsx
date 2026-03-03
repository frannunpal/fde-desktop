import { type FC, useEffect, useRef } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import BiIcon from '@presentation/Components/Shared/BiIcon/BiIcon';
import classes from './GithubApp.module.css';

const GITHUB_PROFILE_URL = 'https://github.com/frannunpal';

const GithubApp: FC<WindowContentProps> = ({ notifyReady, window: win }) => {
  const hasNotified = useRef(false);

  useEffect(() => {
    if (hasNotified.current) return;
    hasNotified.current = true;
    notifyReady?.({
      ...(win?.contentData ?? {}),
      openInBrowser: () => {
        globalThis.window.open(GITHUB_PROFILE_URL, '_blank', 'noopener,noreferrer');
      },
    });
  }, [notifyReady, win]);

  const handleOpenInBrowser = () => {
    globalThis.window.open(GITHUB_PROFILE_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <Center className={classes.container}>
      <Stack align="center" gap="md">
        <BiIcon name="BiLogoGithub" size={48} color="#333" />
        <Text size="lg" fw={500}>
          GitHub Profile
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          GitHub blocks embedding in iframes for security reasons.
          <br />
          Click below to go to my GitHub profile.
        </Text>
        <Button
          leftSection={<BiIcon name="BiLogoGithub" size={16} />}
          onClick={handleOpenInBrowser}
        >
          Open Frannunpal Profile
        </Button>
      </Stack>
    </Center>
  );
};

export default GithubApp;
