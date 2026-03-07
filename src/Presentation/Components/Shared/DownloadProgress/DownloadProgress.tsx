import { type FC, useState, useEffect } from 'react';
import { Progress, Text, Group, Box } from '@mantine/core';
import { useFcIconElement } from '@presentation/Hooks/useFcIcon';
import type { DownloadState } from '@presentation/Hooks/useDownload';
import classes from './DownloadProgress.module.css';

interface DownloadProgressProps {
  state: DownloadState;
  ariaLabel?: string;
  minDisplayTime?: number;
}

const formatKb = (bytes: number): string => (bytes / 1024).toFixed(1);

const DownloadProgress: FC<DownloadProgressProps> = ({
  state,
  ariaLabel = 'Download progress',
  minDisplayTime = 1000,
}) => {
  const { status, loaded, total } = state;
  const processIcon = useFcIconElement('FcProcess', { size: 24 });
  const [doneTimestamp, setDoneTimestamp] = useState<number | null>(null);

  useEffect(() => {
    if (status !== 'done' && status !== 'error') return;

    const ts = Date.now();
    const timer = setTimeout(() => {
      setDoneTimestamp(ts);
    }, minDisplayTime);
    return () => clearTimeout(timer);
  }, [status, minDisplayTime]);

  if (status === 'idle') return null;

  const label =
    total !== null ? `${formatKb(loaded)} / ${formatKb(total)} KB` : `${formatKb(loaded)} KB`;

  if (!doneTimestamp) {
    return (
      <Group gap="sm" align="center" justify="center" style={{ minHeight: 40 }}>
        <Box className={classes.spinner} data-testid="process-icon">
          {processIcon}
        </Box>
        <Text size="sm">{label}</Text>
      </Group>
    );
  }

  return (
    <Progress value={100} size="sm" aria-label={ariaLabel}>
      <Progress.Label>{formatKb(loaded)} KB</Progress.Label>
    </Progress>
  );
};

export default DownloadProgress;
