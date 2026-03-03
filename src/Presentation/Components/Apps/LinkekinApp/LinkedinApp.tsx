import { type FC, useEffect, useRef } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import BiIcon from '@presentation/Components/Shared/BiIcon/BiIcon';
import classes from './LinkedinApp.module.css';

const LINKEDIN_MY_PROFILE_URL =
  'https://www.linkedin.com/in/francisco-n%C3%BA%C3%B1ez-palomares-74a484171/';

const LinkedinApp: FC<WindowContentProps> = ({ notifyReady, window: win }) => {
  const hasNotified = useRef(false);

  useEffect(() => {
    if (hasNotified.current) return;
    hasNotified.current = true;
    notifyReady?.({
      ...(win?.contentData ?? {}),
      openInBrowser: () => {
        globalThis.window.open(LINKEDIN_MY_PROFILE_URL, '_blank', 'noopener,noreferrer');
      },
    });
  }, [notifyReady, win]);

  const handleOpenInBrowser = () => {
    globalThis.window.open(LINKEDIN_MY_PROFILE_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <Center className={classes.container}>
      <Stack align="center" gap="md">
        <BiIcon name="BiLogoLinkedinSquare" size={48} color="#0A66C2" />
        <Text size="lg" fw={500}>
          LinkedIn Profile
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          LinkedIn blocks embedding in iframes for security reasons.
          <br />
          Click below to go to my linkedin profile.
        </Text>
        <Button
          leftSection={<BiIcon name="BiLogoLinkedinSquare" size={16} />}
          onClick={handleOpenInBrowser}
        >
          Open Francisco Núñez Profile
        </Button>
      </Stack>
    </Center>
  );
};

export default LinkedinApp;
