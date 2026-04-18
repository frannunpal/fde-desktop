import { type FC } from 'react';
import { Center, Stack, Text, Button, Anchor } from '@mantine/core';
import { useFcIconElement } from '../../../hooks/useDynamicIcon';

export interface CustomAppOfflineProps {
  appId: string;
}

export const CustomAppOffline: FC<CustomAppOfflineProps> = ({ appId }) => {
  const handleOpenWelcome = () => {
    const fde = (window as unknown as { __FDE_API__?: { openApp: (id: string) => void } })
      .__FDE_API__;
    fde?.openApp('welcome');
  };

  const Icon = useFcIconElement('FcDoNotInsert', { size: 48 });

  return (
    <Center style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">
          {Icon}
        </Text>
        <Text size="lg" fw={700} ta="center">
          Development Server Offline
        </Text>
        <Text size="sm" c="dimmed" ta="center">
          The app &quot;{appId}&quot; cannot be loaded because the development server is offline.
        </Text>
        <Button variant="light" onClick={handleOpenWelcome}>
          Open Welcome App
        </Button>
        <Anchor
          href="https://github.com/frannunpal/frannunpal.github.io/issues"
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
        >
          File an issue on GitHub
        </Anchor>
      </Stack>
    </Center>
  );
};

export default CustomAppOffline;
