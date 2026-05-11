import { type FC, memo, useMemo } from 'react';
import { Text, Avatar, Group, Paper } from '@mantine/core';
import { motion } from 'framer-motion';
import type { ChatMessage, ChatAttachment } from '../Types';
import { AttachmentPreview } from './AttachmentPreview';
import { MessageStatus } from './MessageStatus';
import classes from './MessageItem.module.css';

interface MessageItemProps {
  message: ChatMessage;
  showTimestamp: boolean;
  showAvatar: boolean;
  showSenderName: boolean;
  onRetry?: () => void;
  onAttachmentClick?: (attachment: ChatAttachment) => void;
}

const formatTime = (date: Date): string =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const MessageItem: FC<MessageItemProps> = memo(
  ({ message, showTimestamp, showAvatar, showSenderName, onRetry, onAttachmentClick }) => {
    const isUser = message.sender === 'user';
    const hasError = message.status === 'error';

    const attachments = useMemo(() => message.attachments ?? [], [message.attachments]);

    return (
      <motion.div
        className={`${classes.message} ${isUser ? classes.sent : classes.received}`}
        data-testid={`message-${message.id}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {showAvatar && !isUser && (
          <Avatar
            src={message.avatarUrl}
            size="sm"
            radius="xl"
            className={classes.avatar}
            style={message.avatarColor ? { backgroundColor: message.avatarColor } : undefined}
          >
            {message.avatarIcon && <span>{message.avatarIcon}</span>}
            {!message.avatarUrl && !message.avatarIcon && message.senderName?.[0]}
          </Avatar>
        )}

        <div className={classes.content}>
          {showSenderName && message.senderName && (
            <Text size="xs" c="dimmed" className={classes.senderName}>
              {message.senderName}
            </Text>
          )}

          <Paper
            shadow="xs"
            className={`${classes.bubble} ${hasError ? classes.errorBubble : ''}`}
            radius="lg"
          >
            {message.content && (
              <Text className={classes.text} size="sm">
                {message.content}
              </Text>
            )}

            {attachments.length > 0 && (
              <Group gap="xs" className={classes.attachments}>
                {attachments.map(attachment => (
                  <AttachmentPreview
                    key={attachment.id}
                    attachment={attachment}
                    onClick={onAttachmentClick ? () => onAttachmentClick(attachment) : undefined}
                  />
                ))}
              </Group>
            )}
          </Paper>

          <Group gap="xs" align="center" className={classes.meta}>
            {showTimestamp && message.timestamp && (
              <Text size="xs" c="dimmed" className={classes.timestamp}>
                {formatTime(message.timestamp)}
              </Text>
            )}

            {isUser && (
              <MessageStatus
                status={message.status}
                errorMessage={message.errorMessage}
                onRetry={onRetry}
              />
            )}
          </Group>
        </div>

        {showAvatar && isUser && (
          <Avatar
            src={message.avatarUrl}
            size="sm"
            radius="xl"
            className={classes.avatar}
            style={message.avatarColor ? { backgroundColor: message.avatarColor } : undefined}
          />
        )}
      </motion.div>
    );
  },
);

MessageItem.displayName = 'MessageItem';

export { MessageItem };
