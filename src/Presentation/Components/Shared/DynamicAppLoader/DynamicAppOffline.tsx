import { type FC } from 'react';
import { Center, Stack, Text, Button, Anchor } from '@mantine/core';
import { FcDoNotInsert } from 'react-icons/fc';

export interface DynamicAppOfflineProps {
  appId: string;
}

export const DynamicAppOffline: FC<DynamicAppOfflineProps> = ({ appId }) => {
  const handleOpenWelcome = () => {
    const fran = (window as unknown as { __FRAN_API__?: { openApp: (id: string) => void } })
      .__FRAN_API__;
    fran?.openApp('welcome');
  };

  return (
    <Center style={{ width: '100%', height: '100%' }}>
      <Stack align="center" gap="lg" p="xl" maw={400}>
        <Text size="3rem">
          <FcDoNotInsert />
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

export default DynamicAppOffline;
