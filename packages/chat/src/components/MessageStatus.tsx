import { type FC } from 'react';
import { Tooltip, ActionIcon, Badge } from '@mantine/core';
import { FiAlertCircle } from 'react-icons/fi';
import { motion } from 'framer-motion';
import type { MessageStatus as Status } from '../Types';
import classes from './MessageStatus.module.css';

interface MessageStatusProps {
  status?: Status;
  errorMessage?: string;
  onRetry?: () => void;
}

const PENDING_TEXT = 'Sending...';

const MessageStatus: FC<MessageStatusProps> = ({ status, errorMessage, onRetry }) => {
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
          {PENDING_TEXT}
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
          aria-label="Retry send"
        >
          <FiAlertCircle size={14} />
        </ActionIcon>
      </Tooltip>
    );
  }

  return null;
};

export { MessageStatus };
