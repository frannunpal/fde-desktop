---
title: Chat Package
created: 2026-04-25
updated: 2026-04-25
type: entity
tags: [chat, package, components]
sources: [packages/chat/]
---

# Chat Package

![Chat Package Structure](../../assets/chat-package-structure.svg)

Standalone chat UI package for FDE Desktop with message list, input, and typing indicators.

## Overview

`@fde-desktop/chat` is a separate package that provides reusable chat components. It's designed to be consumed by any app that needs chat functionality.

## Package Structure

```
packages/chat/
├── src/
│   ├── ChatWindow.tsx           # Main chat window component
│   ├── ChatWindow.module.css    # Styles
│   ├── ChatWindow.stories.tsx   # Storybook stories
│   ├── ChatWindow.test.tsx      # Unit tests
│   ├── Types.ts                 # TypeScript interfaces
│   ├── components/
│   │   ├── ChatInput.tsx        # Message input with attachment support
│   │   ├── ChatInput.module.css
│   │   ├── MessageItem.tsx      # Individual message rendering
│   │   ├── MessageItem.module.css
│   │   ├── MessageList.tsx      # Scrollable message container
│   │   ├── MessageList.module.css
│   │   ├── MessageStatus.tsx    # Sent/delivered/read indicators
│   │   ├── MessageStatus.module.css
│   │   ├── TypingIndicator.tsx  # Animated typing dots
│   │   ├── TypingIndicator.module.css
│   │   ├── AttachmentPreview.tsx # Image/file preview
│   │   ├── AttachmentPreview.module.css
│   │   └── index.ts
│   └── index.ts                 # Public API
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── playwright.config.ts
```

## Components

### ChatWindow

Main container component:

```tsx
import { ChatWindow } from '@fde-desktop/chat';

<ChatWindow
  messages={messages}
  onSendMessage={handleSend}
  typingUsers={['Alice', 'Bob']}
  showTypingIndicator={true}
/>
```

### ChatInput

Rich input with attachment support:

```tsx
<ChatInput
  onSend={handleSend}
  onAttach={handleAttach}
  placeholder="Type a message..."
  disabled={false}
/>
```

### MessageItem

Individual message rendering:

```tsx
<MessageItem
  message={message}
  isOwn={message.sender === currentUser}
  showAvatar={true}
/>
```

### TypingIndicator

Animated typing indicator:

```tsx
<TypingIndicator users={['Alice', 'Bob']} />
// Renders: "Alice, Bob are typing..." with animated dots
```

### AttachmentPreview

File/image preview:

```tsx
<AttachmentPreview
  file={file}
  onRemove={handleRemove}
  thumbnail={thumbnailUrl}
/>
```

## Types

```typescript
interface ChatMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: Date;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'error';
  attachments?: Attachment[];
}

interface Attachment {
  id: string;
  name: string;
  type: 'image' | 'file' | 'video' | 'audio';
  url: string;
  thumbnail?: string;
  size: number;
}

interface ChatUser {
  id: string;
  name: string;
  avatar?: string;
  isTyping?: boolean;
}
```

## Usage Example

```tsx
import { ChatWindow } from '@fde-desktop/chat';
import { useState } from 'react';

function MyApp() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  
  const handleSend = (content: string, attachments?: File[]) => {
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'me',
      content,
      timestamp: new Date(),
      status: 'sending',
    };
    setMessages(prev => [...prev, message]);
  };
  
  return (
    <ChatWindow
      messages={messages}
      onSendMessage={handleSend}
      typingUsers={['Alice']}
    />
  );
}
```

## Testing

### Unit Tests

```bash
cd packages/chat
bun test
```

### Visual Tests

```bash
cd packages/chat
bun run test:visual
```

## Storybook

View components in isolation:

```bash
cd packages/chat
bun run storybook
```

## Integration with FDE Desktop

To use chat in a custom app:

```tsx
// src/Presentation/Components/Apps/ChatApp/ChatApp.tsx
import { ChatWindow } from '@fde-desktop/chat';

export function ChatApp() {
  return (
    <ChatWindow
      messages={messages}
      onSendMessage={handleSend}
      typingUsers={typingUsers}
    />
  );
}
```

## Related

- [[architecture]] — Overall architecture
- [[custom-apps]] — Creating custom apps