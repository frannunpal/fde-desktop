import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ChatWindow } from './ChatWindow';
import type { ChatMessage } from './Types';

const meta: Meta<typeof ChatWindow> = {
  title: 'Common components/ChatWindow',
  component: ChatWindow,
  parameters: {
    layout: 'centered',
  },
  argTypes: {
    onSend: { action: 'send' },
    onRetry: { action: 'retry' },
    onAttachmentClick: { action: 'attachmentClick' },
    showTimestamps: { control: 'boolean' },
    showAvatars: { control: 'boolean' },
    showSenderName: { control: 'boolean' },
    disabled: { control: 'boolean' },
    allowAttachments: { control: 'boolean' },
    loading: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof ChatWindow>;

const sampleMessages: ChatMessage[] = [
  {
    id: '1',
    content: 'Hello! How can I help you today?',
    sender: 'other',
    senderName: 'Assistant',
    timestamp: new Date(Date.now() - 60000),
  },
  {
    id: '2',
    content: 'I need help with the chat component',
    sender: 'user',
    timestamp: new Date(Date.now() - 30000),
  },
  {
    id: '3',
    content: 'Sure! Let me explain how it works...',
    sender: 'other',
    senderName: 'Assistant',
    timestamp: new Date(),
  },
];

export const Default: Story = {
  args: {
    messages: sampleMessages,
    showTimestamps: true,
    showAvatars: true,
    showSenderName: true,
    placeholder: 'Type a message...',
  },
};

export const Empty: Story = {
  args: {
    messages: [],
    emptyMessage: 'No messages yet. Start a conversation!',
    placeholder: 'Type a message...',
  },
};

export const WithAvatars: Story = {
  args: {
    messages: [
      {
        id: '1',
        content: 'Hey there!',
        sender: 'other',
        senderName: 'Alice',
        avatarUrl: 'https://i.pravatar.cc/150?img=1',
        timestamp: new Date(),
      },
      {
        id: '2',
        content: 'Hi Alice!',
        sender: 'user',
        avatarUrl: 'https://i.pravatar.cc/150?img=2',
        timestamp: new Date(),
      },
    ],
    showAvatars: true,
    showSenderName: true,
  },
};

export const WithTypingIndicator: Story = {
  args: {
    messages: sampleMessages,
    typingText: 'Alice is typing...',
    typingAvatarUrl: 'https://i.pravatar.cc/150?img=2',
    showAvatars: true,
    showSenderName: true,
  },
};

export const WithAttachments: Story = {
  args: {
    messages: [
      {
        id: '1',
        content: 'Here are the files you requested',
        sender: 'user',
        timestamp: new Date(),
        attachments: [
          {
            id: 'att-1',
            type: 'image',
            name: 'screenshot.png',
            url: 'https://picsum.photos/200/150',
            mimeType: 'image/png',
          },
          {
            id: 'att-2',
            type: 'file',
            name: 'document.pdf',
            url: '#',
            size: 245678,
            mimeType: 'application/pdf',
          },
        ],
      },
      {
        id: '2',
        content: "Thanks! I'll review them.",
        sender: 'other',
        senderName: 'Bot',
        timestamp: new Date(),
      },
    ],
    allowAttachments: true,
    showAvatars: true,
    showSenderName: true,
  },
};

export const WithError: Story = {
  args: {
    messages: [
      {
        id: '1',
        content: 'Hello',
        sender: 'other',
        senderName: 'Bot',
        timestamp: new Date(),
      },
      {
        id: '2',
        content: 'This failed to send',
        sender: 'user',
        status: 'error',
        errorMessage: 'Network error. Click to retry.',
        timestamp: new Date(),
      },
      {
        id: '3',
        content: 'This is pending...',
        sender: 'user',
        status: 'pending',
        timestamp: new Date(),
      },
    ],
    showAvatars: true,
    showSenderName: true,
  },
};

export const Loading: Story = {
  args: {
    messages: [],
    loading: true,
    loadingMessage: 'Loading conversation...',
  },
};

export const GlobalError: Story = {
  args: {
    messages: sampleMessages,
    error: 'Connection lost. Messages may not be sent.',
    showAvatars: true,
    showSenderName: true,
  },
};

export const WithAttachmentInput: Story = {
  args: {
    messages: [],
    allowAttachments: true,
    acceptedFileTypes: ['image/*', 'application/pdf'],
    maxAttachmentSize: 5 * 1024 * 1024,
    placeholder: 'Type a message or attach files...',
  },
};

// Interactive story with state
const InteractiveChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState<string | undefined>();

  const handleSend = async (content: string) => {
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      content,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);

    // Simulate typing
    setTyping('Bot is typing...');

    // Simulate response
    setTimeout(() => {
      setTyping(undefined);
      const reply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: `You said: "${content}"`,
        sender: 'other',
        senderName: 'Bot',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, reply]);
    }, 1500);
  };

  return (
    <ChatWindow
      messages={messages}
      onSend={handleSend}
      typingText={typing}
      showAvatars
      showSenderName
      placeholder="Type a message..."
    />
  );
};

export const Interactive: Story = {
  render: () => <InteractiveChat />,
};

// Story mode with choices
export const StoryMode: Story = {
  args: {
    messages: [
      {
        id: '1',
        content: 'You find yourself at a crossroads. The path splits in three directions.',
        sender: 'other',
        senderName: 'Narrator',
        timestamp: new Date(Date.now() - 5000),
      },
      {
        id: '2',
        content: 'To the north, you see smoke rising from a distant village.',
        sender: 'other',
        senderName: 'Narrator',
        timestamp: new Date(Date.now() - 4000),
      },
      {
        id: '3',
        content: 'To the east, a dark forest looms. To the west, the sound of running water.',
        sender: 'other',
        senderName: 'Narrator',
        timestamp: new Date(),
      },
    ],
    mode: 'story',
    storyChoices: [
      { id: 'choice-1', text: 'Go north towards the village', disabled: false },
      { id: 'choice-2', text: 'Enter the dark forest', disabled: false },
      { id: 'choice-3', text: 'Follow the sound of water', disabled: false },
    ],
    onStoryChoice: (choiceId: string) => console.log('Choice selected:', choiceId),
    canContinueStory: false,
    showAvatars: true,
    showSenderName: true,
  },
};

// Story mode with continue button
export const StoryModeContinue: Story = {
  args: {
    messages: [
      {
        id: '1',
        content: 'The mysterious figure nods slowly.',
        sender: 'other',
        senderName: 'Narrator',
        timestamp: new Date(),
      },
    ],
    mode: 'story',
    storyChoices: [],
    canContinueStory: true,
    onStoryContinue: () => console.log('Continue pressed'),
    showAvatars: true,
    showSenderName: true,
  },
};

// Action buttons
const ActionButtonsExample = () => {
  const [_clicked, setClicked] = useState<string | null>(null);

  return (
    <ChatWindow
      messages={[
        {
          id: '1',
          content: 'What would you like to do next?',
          sender: 'other',
          senderName: 'Game Master',
          timestamp: new Date(),
        },
      ]}
      onSend={() => {}}
      actionButtons={[
        { id: 'hunt', label: 'Hunt for food', color: 'red', onClick: () => setClicked('hunt') },
        {
          id: 'think',
          label: 'Think carefully',
          color: 'blue',
          onClick: () => setClicked('think'),
        },
        {
          id: 'plan',
          label: 'Plan your next move',
          color: 'green',
          onClick: () => setClicked('plan'),
        },
        { id: 'wait', label: 'Wait and observe', color: 'gray', onClick: () => setClicked('wait') },
      ]}
      showAvatars
      showSenderName
      placeholder=""
    />
  );
};

export const WithActionButtons: Story = {
  render: () => <ActionButtonsExample />,
};
