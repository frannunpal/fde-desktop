/**
 * @fde-desktop/chat
 * Reusable chat window component for React applications
 */

// Main component
export { ChatWindow, default as ChatWindowDefault } from './ChatWindow';
export type {
  ChatWindowProps,
  ChatMessage,
  ChatAttachment,
  MessageSender,
  StoryChoice,
  ChatWindowStoryProps,
  ChatWindowActionButtonsProps,
  ChatActionButton,
} from './Types';
export type { MessageStatus as MessageStatusType } from './Types';

// Sub-components (for advanced usage)
export {
  MessageList,
  MessageItem,
  ChatInput,
  TypingIndicator,
  AttachmentPreview,
  MessageStatus,
} from './components';
