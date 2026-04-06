import { type FC } from 'react';
import { Center, Loader, Text, Stack } from '@mantine/core';

export interface AppLoadingProps {
  message?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const AppLoading: FC<AppLoadingProps> = ({ message = 'Loading...', size = 'lg' }) => (
  <Center style={{ width: '100%', height: '100%' }}>
    <Stack align="center" gap="md">
      <Loader size={size} />
      <Text c="dimmed">{message}</Text>
    </Stack>
  </Center>
);

export default AppLoading;
