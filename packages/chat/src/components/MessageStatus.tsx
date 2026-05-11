import { type FC } from 'react';
import { Tooltip, ActionIcon, Badge } from '@mantine/core';
import { useFiIconElement } from '@fde-desktop/fde-core';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { MessageStatus as Status } from '../Types';
import classes from './MessageStatus.module.css';

interface MessageStatusProps {
  status?: Status;
  errorMessage?: string;
  onRetry?: () => void;
}

const MessageStatus: FC<MessageStatusProps> = ({ status, errorMessage, onRetry }) => {
  const { t } = useTranslation('common');
  const AlertIcon = useFiIconElement('FiAlertCircle', { size: 14 });
  if (!status || status === 'sent') {
    return null;
  }

  if (status === 'pending') {
    return (
      <motion.div
        className={classes.status}
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ repeat: Infinity, duration: 1.5 }}
      >
        <Badge size="xs" variant="light" color="gray">
          {t('common:chat.pending')}
        </Badge>
      </motion.div>
    );
  }

  if (status === 'error') {
    return (
      <Tooltip label={errorMessage || 'Failed to send. Click to retry.'}>
        <ActionIcon
          size="xs"
          variant="subtle"
          color="red"
          onClick={onRetry}
          className={classes.errorButton}
          aria-label={t('common:chat.retry')}
        >
          {AlertIcon}
        </ActionIcon>
      </Tooltip>
    );
  }

  return null;
};

export { MessageStatus };
