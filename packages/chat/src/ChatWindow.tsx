import { type FC, useRef, useEffect, useState, useCallback } from 'react';
import { ScrollArea, Text, Center, Stack, Loader, Paper } from '@mantine/core';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageList } from './components/MessageList';
import { ChatInput } from './components/ChatInput';
import { TypingIndicator } from './components/TypingIndicator';
import type { ChatWindowProps, ChatMessage } from './Types';
import classes from './ChatWindow.module.css';

// Type for the notifications hook from @fde-desktop/fde-core
type UseNotifications = () => {
  notify: (title: string, message: string, options?: { fcIcon?: string }) => string;
};

// Optional peer dependency - will be undefined if @fde-desktop/fde-core is not installed
let useNotifications: UseNotifications | undefined;

// Try to load the optional peer dependency at module initialization
// This is a common pattern for optional dependencies in library code
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  useNotifications = require('@fde-desktop/fde-core').useNotifications;
} catch {
  // Package not installed - notifications feature will be disabled
}

const ChatWindow: FC<ChatWindowProps> = ({
  messages,
  onSend,
  onRetry,
  onAttachmentClick,
  placeholder = 'Type a message...',
  disabled = false,
  showTimestamps = true,
  showAvatars = true,
  showSenderName = false,
  maxHeight = '400px',
  className,
  emptyMessage = 'No messages yet',
  emptyIcon,
  loading = false,
  loadingMessage = 'Loading messages...',
  typingText,
  typingAvatarUrl,
  allowAttachments = false,
  acceptedFileTypes,
  maxAttachmentSize = 10 * 1024 * 1024,
  maxAttachments = 5,
  error,
  enableNotifications = false,
  onNotification,
  // Story mode props
  mode,
  storyChoices,
  onStoryChoice,
  canContinueStory,
  onStoryContinue,
  // Action buttons props
  actionButtons,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pendingAttachments, setPendingAttachments] = useState<File[]>([]);
  const prevMessagesRef = useRef<ChatMessage[]>([]);
  const notifications = useNotifications?.();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typingText]);

  useEffect(() => {
    if (!enableNotifications || !notifications) return;

    const prevMessages = prevMessagesRef.current;
    const prevIds = new Set(prevMessages.map(m => m.id));

    const newMessages = messages.filter(
      m => !prevIds.has(m.id) && (m.sender === 'other' || m.sender === 'system'),
    );

    for (const msg of newMessages) {
      const handled = onNotification?.(msg);
      if (handled === true) continue;

      const senderName = msg.senderName || (msg.sender === 'system' ? 'System' : 'Chat');
      const title = senderName;
      let messageText = msg.content;

      if (messageText && messageText.length > 100) {
        messageText = messageText.substring(0, 97) + '...';
      }

      if (msg.attachments && msg.attachments.length > 0) {
        const attachmentText =
          msg.attachments.length === 1 ? '1 attachment' : `${msg.attachments.length} attachments`;
        messageText = messageText ? `${messageText}\n📎 ${attachmentText}` : attachmentText;
      }

      notifications.notify(title, messageText, { fcIcon: msg.avatarIcon });
    }

    prevMessagesRef.current = messages;
  }, [messages, enableNotifications, notifications, onNotification]);

  const handleSend = useCallback(
    async (content: string, attachments?: File[]) => {
      await onSend(content, attachments);
      setPendingAttachments([]);
    },
    [onSend],
  );

  const handleAttachmentSelect = useCallback(
    (files: File[]) => {
      setPendingAttachments(prev => [...prev, ...files].slice(0, maxAttachments));
    },
    [maxAttachments],
  );

  const handleRemoveAttachment = useCallback((index: number) => {
    setPendingAttachments(prev => prev.filter((_, i) => i !== index));
  }, []);

  return (
    <Stack gap={0} className={`${classes.root} ${className || ''}`} data-testid="chat-window">
      <ScrollArea.Autosize
        className={classes.messageList}
        style={{ maxHeight }}
        viewportRef={scrollRef}
      >
        {loading && (
          <Center className={classes.loading}>
            <Stack align="center" gap="xs">
              <Loader size="sm" />
              <Text size="sm" c="dimmed">
                {loadingMessage}
              </Text>
            </Stack>
          </Center>
        )}

        {!loading && messages.length === 0 && (
          <Center className={classes.empty}>
            <Paper shadow="xs" p="lg" radius="md">
              <Stack align="center" gap="sm">
                {emptyIcon && <div className={classes.emptyIcon}>{emptyIcon}</div>}
                <Text size="sm" c="dimmed">
                  {emptyMessage}
                </Text>
              </Stack>
            </Paper>
          </Center>
        )}

        {!loading && messages.length > 0 && (
          <MessageList
            messages={messages}
            showTimestamps={showTimestamps}
            showAvatars={showAvatars}
            showSenderName={showSenderName}
            onRetry={onRetry}
            onAttachmentClick={onAttachmentClick}
          />
        )}

        <AnimatePresence>
          {typingText && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <TypingIndicator text={typingText} avatarUrl={typingAvatarUrl} />
            </motion.div>
          )}
        </AnimatePresence>
      </ScrollArea.Autosize>

      {error && (
        <Paper className={classes.errorBanner} data-testid="chat-error">
          <Text c="red" size="sm">
            {error}
          </Text>
        </Paper>
      )}

      <ChatInput
        onSend={handleSend}
        placeholder={placeholder}
        disabled={disabled || loading}
        allowAttachments={allowAttachments}
        acceptedFileTypes={acceptedFileTypes}
        maxAttachmentSize={maxAttachmentSize}
        pendingAttachments={pendingAttachments}
        onAttachmentSelect={handleAttachmentSelect}
        onRemoveAttachment={handleRemoveAttachment}
        // Story mode props
        mode={mode}
        storyChoices={storyChoices}
        onStoryChoice={onStoryChoice}
        canContinueStory={canContinueStory}
        onStoryContinue={onStoryContinue}
        // Action buttons props
        actionButtons={actionButtons}
      />
    </Stack>
  );
};

export { ChatWindow };
export default ChatWindow;
