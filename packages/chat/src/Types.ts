/**
 * @fde-desktop/chat - Types
 * TypeScript interfaces for the ChatWindow component
 */

export type MessageSender = 'user' | 'system' | 'other';

export type MessageStatus = 'pending' | 'sent' | 'error';

export interface ChatAttachment {
  id: string;
  type: 'image' | 'file' | 'audio' | 'video';
  name: string;
  url: string; // URL of the file (blob:// or idb://)
  size?: number; // bytes
  mimeType?: string;
  thumbnailUrl?: string; // For images/videos
}

export interface ChatMessage {
  id: string;
  content: string; // Message text (can be empty if only attachments)
  sender: MessageSender;
  senderName?: string;
  timestamp?: Date;
  avatarUrl?: string;
  avatarIcon?: string; // Icon name for avatar fallback
  /** Dynamic avatar color from FDE theme */
  avatarColor?: string;
  attachments?: ChatAttachment[];
  status?: MessageStatus;
  errorMessage?: string; // Error message if status === 'error'
  isRead?: boolean;
}

export interface StoryChoice {
  id: string;
  text: string;
  disabled?: boolean;
}

export interface ChatActionButton {
  id: string;
  label: string;
  icon?: React.ReactNode;
  variant?: 'filled' | 'light' | 'outline' | 'subtle' | 'transparent';
  color?: string;
  disabled?: boolean;
  onClick: () => void | Promise<void>;
}

export interface ChatWindowStoryProps {
  /** Story mode: disables text input, shows choice buttons */
  mode?: 'chat' | 'story';
  /** Available choices in story mode */
  storyChoices?: StoryChoice[];
  /** Callback when user selects a choice */
  onStoryChoice?: (choiceId: string) => void;
  /** Whether story can continue (show Continue button) */
  canContinueStory?: boolean;
  /** Callback when user clicks Continue in story mode */
  onStoryContinue?: () => void;
}

export interface ChatWindowActionButtonsProps {
  /** Custom action buttons to display instead of default input (replaces chat input when provided with single button, or shows multiple) */
  actionButtons?: ChatActionButton[];
}

export interface ChatWindowProps extends ChatWindowStoryProps, ChatWindowActionButtonsProps {
  messages: ChatMessage[];
  onSend: (content: string, attachments?: File[]) => void | Promise<void>;
  onRetry?: (messageId: string) => void | Promise<void>;
  onAttachmentClick?: (attachment: ChatAttachment) => void;
  placeholder?: string;
  disabled?: boolean;
  showTimestamps?: boolean;
  showAvatars?: boolean;
  showSenderName?: boolean;
  maxHeight?: string;
  className?: string;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
  loading?: boolean;
  loadingMessage?: string;
  typingText?: string;
  typingAvatarUrl?: string;
  allowAttachments?: boolean;
  acceptedFileTypes?: string[];
  maxAttachmentSize?: number;
  maxAttachments?: number;
  error?: string | null;
  /** Enable desktop notifications for new messages (requires @fde-desktop/fde-core) */
  enableNotifications?: boolean;
  /** Custom notification handler. Receives message that triggered the notification. Return true to prevent default notification. */
  onNotification?: (message: ChatMessage) => boolean | void;
}
