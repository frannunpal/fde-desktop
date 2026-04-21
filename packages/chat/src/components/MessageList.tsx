import { type FC, useCallback } from 'react';
import { Box } from '@mantine/core';
import { MessageItem } from './MessageItem';
import type { ChatMessage, ChatAttachment } from '../Types';
import classes from './MessageList.module.css';

interface MessageListProps {
  messages: ChatMessage[];
  showTimestamps: boolean;
  showAvatars: boolean;
  showSenderName: boolean;
  onRetry?: (messageId: string) => void;
  onAttachmentClick?: (attachment: ChatAttachment) => void;
}

const MessageList: FC<MessageListProps> = ({
  messages,
  showTimestamps,
  showAvatars,
  showSenderName,
  onRetry,
  onAttachmentClick,
}) => {
  const handleRetry = useCallback(
    (messageId: string) => {
      onRetry?.(messageId);
    },
    [onRetry],
  );

  return (
    <Box className={classes.messageList} data-testid="message-list">
      {messages.map(message => (
        <MessageItem
          key={message.id}
          message={message}
          showTimestamp={showTimestamps}
          showAvatar={showAvatars}
          showSenderName={showSenderName}
          onRetry={onRetry ? () => handleRetry(message.id) : undefined}
          onAttachmentClick={onAttachmentClick}
        />
      ))}
    </Box>
  );
};

export { MessageList };
export default MessageList;
