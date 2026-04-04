import { type FC } from 'react';
import { Center, Progress, Stack, Text, useMantineTheme } from '@mantine/core';
import type { LoadingProgress } from '../../../types/LoadingState';

export interface CustomAppLoadingScreenProps {
  progress: LoadingProgress;
  windowIcon?: string;
}

export const CustomAppLoadingScreen: FC<CustomAppLoadingScreenProps> = ({
  progress,
  windowIcon,
}) => {
  const theme = useMantineTheme();

  const getStateLabel = () => {
    switch (progress.state) {
      case 'fetching':
        return 'Fetching app info...';
      case 'compiling':
        return 'Compiling app...';
      case 'loading':
        return 'Loading app...';
      case 'ready':
        return 'Ready!';
      case 'error':
        return 'Error loading app';
      default:
        return 'Loading...';
    }
  };

  const getProgressColor = () => {
    if (progress.state === 'error') return 'red';
    if (progress.state === 'ready') return 'green';
    return theme.primaryColor;
  };

  return (
    <Center style={{ width: '100%', height: '100%' }} data-testid="custom-app-loading">
      <Stack align="center" gap="lg" p="xl">
        {windowIcon && <Text size="3rem">{windowIcon}</Text>}
        <Text size="lg" fw={700}>
          {progress.appName || 'App'}
        </Text>
        <Progress
          value={progress.progress}
          size="lg"
          radius="xl"
          animated={progress.state === 'loading' || progress.state === 'compiling'}
          style={{ minWidth: 200 }}
          color={getProgressColor()}
        />
        <Text size="sm" c="dimmed">
          {getStateLabel()}
        </Text>
        {progress.state === 'error' && (
          <Text size="xs" c="red" ta="center">
            {progress.error}
          </Text>
        )}
        <Text size="xs" c="gray">
          {progress.progress}%
        </Text>
      </Stack>
    </Center>
  );
};

export default CustomAppLoadingScreen;
