import type { Meta, StoryObj } from '@storybook/react';
import type { FC } from 'react';
import { makeWindow } from '@/Shared/Testing/Utils/makeWindow';
import AppWithPickerOpen from '@/Shared/Testing/Utils/AppWithPickerOpen';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import { LuHeading1, LuHeading2 } from 'react-icons/lu';
import VscIcon from '@presentation/Components/Shared/VscIcon/VscIcon';
import BiIcon from '@presentation/Components/Shared/BiIcon/BiIcon';
import DirtyIndicator from '@presentation/Components/Shared/DirtyIndicator/DirtyIndicator';
import classes from './NotesApp.module.css';

/* ── Shared nodes ─────────────────────────────────────────────────────── */

const notesFolder: FolderNode = {
  id: 'folder-notes',
  name: 'Notes',
  type: 'folder',
  parentId: null,
  children: ['file-welcome', 'file-todo'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const fileWelcome: FileNode = {
  id: 'file-welcome',
  name: 'welcome.md',
  type: 'file',
  parentId: 'folder-notes',
  content: `# Welcome to NotesApp

This is a **markdown** editor powered by [TipTap](https://tiptap.dev).

## Features

- Rich text editing
- *Italic*, **bold**, ~~strikethrough~~
- \`inline code\` and code blocks
- Bullet and ordered lists
- Blockquotes

> Write something great today.
`,
  mimeType: 'text/markdown',
  url: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const fileTodo: FileNode = {
  id: 'file-todo',
  name: 'todo.md',
  type: 'file',
  parentId: 'folder-notes',
  content: `# TODO

- [ ] Buy groceries
- [ ] Write documentation
- [x] Set up NotesApp
`,
  mimeType: 'text/markdown',
  url: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const fsNodes = [notesFolder, fileWelcome, fileTodo];

/* ── Toolbar Mock for Storybook Controls ───────────────────────────────── */

interface NotesAppToolbarProps {
  isDirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  isBold: boolean;
  isItalic: boolean;
  isStrike: boolean;
  isCode: boolean;
  isH1: boolean;
  isH2: boolean;
  isBulletList: boolean;
  isOrderedList: boolean;
  isBlockquote: boolean;
  isCodeBlock: boolean;
}

const MockToolbar: FC<NotesAppToolbarProps> = ({
  isDirty,
  canUndo,
  canRedo,
  isBold,
  isItalic,
  isStrike,
  isCode,
  isH1,
  isH2,
  isBulletList,
  isOrderedList,
  isBlockquote,
  isCodeBlock,
}) => (
  <div className={classes.container}>
    <div className={classes.toolbar} role="toolbar" aria-label="Text formatting">
      <button
        className={`${classes.toolbarBtn} ${isBold ? classes.active : ''}`}
        disabled={false}
        title="Bold"
        aria-label="Bold"
      >
        <VscIcon name="VscBold" />
      </button>
      <button
        className={`${classes.toolbarBtn} ${isItalic ? classes.active : ''}`}
        disabled={false}
        title="Italic"
        aria-label="Italic"
      >
        <VscIcon name="VscItalic" />
      </button>
      <button
        className={`${classes.toolbarBtn} ${isStrike ? classes.active : ''}`}
        disabled={false}
        title="Strikethrough"
        aria-label="Strikethrough"
      >
        <BiIcon name="BiStrikethrough" />
      </button>
      <button
        className={`${classes.toolbarBtn} ${isCode ? classes.active : ''}`}
        disabled={false}
        title="Inline code"
        aria-label="Inline code"
      >
        <VscIcon name="VscCode" />
      </button>
      <span className={classes.separator} />
      <button
        className={`${classes.toolbarBtn} ${isH1 ? classes.active : ''}`}
        disabled={false}
        title="Heading 1"
        aria-label="Heading 1"
      >
        <LuHeading1 />
      </button>
      <button
        className={`${classes.toolbarBtn} ${isH2 ? classes.active : ''}`}
        disabled={false}
        title="Heading 2"
        aria-label="Heading 2"
      >
        <LuHeading2 />
      </button>
      <span className={classes.separator} />
      <button
        className={`${classes.toolbarBtn} ${isBulletList ? classes.active : ''}`}
        disabled={false}
        title="Bullet list"
        aria-label="Bullet list"
      >
        <VscIcon name="VscListUnordered" />
      </button>
      <button
        className={`${classes.toolbarBtn} ${isOrderedList ? classes.active : ''}`}
        disabled={false}
        title="Ordered list"
        aria-label="Ordered list"
      >
        <VscIcon name="VscListOrdered" />
      </button>
      <span className={classes.separator} />
      <button
        className={`${classes.toolbarBtn} ${isBlockquote ? classes.active : ''}`}
        disabled={false}
        title="Blockquote"
        aria-label="Blockquote"
      >
        <VscIcon name="VscQuote" />
      </button>
      <button
        className={`${classes.toolbarBtn} ${isCodeBlock ? classes.active : ''}`}
        disabled={false}
        title="Code block"
        aria-label="Code block"
      >
        <VscIcon name="VscTerminal" />
      </button>
      <button
        className={classes.toolbarBtn}
        disabled={false}
        title="Horizontal rule"
        aria-label="Horizontal rule"
      >
        <VscIcon name="VscHorizontalRule" />
      </button>
      <span className={classes.separator} />
      <button className={classes.toolbarBtn} disabled={!canUndo} title="Undo" aria-label="Undo">
        <VscIcon name="VscDiscard" />
      </button>
      <button className={classes.toolbarBtn} disabled={!canRedo} title="Redo" aria-label="Redo">
        <VscIcon name="VscRedo" />
      </button>
      {isDirty && (
        <span className={classes.dirtyIndicator} title="Unsaved changes">
          <DirtyIndicator />
        </span>
      )}
    </div>
    <div
      className={classes.editorContent}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--mantine-color-dimmed)',
        fontSize: 14,
      }}
    >
      Use the controls in the Controls panel to toggle toolbar states
    </div>
  </div>
);

/* ── Meta configuration ───────────────────────────────────────────────── */

const meta: Meta<NotesAppToolbarProps> = {
  title: 'Apps/NotesApp',
  parameters: { layout: 'fullscreen' },
  argTypes: {
    isDirty: {
      control: 'boolean',
      description: 'Shows the FcSynchronize unsaved indicator',
    },
    canUndo: {
      control: 'boolean',
      description: 'Enable Undo button',
    },
    canRedo: {
      control: 'boolean',
      description: 'Enable Redo button',
    },
    isBold: {
      control: 'boolean',
      description: 'Bold text active state',
    },
    isItalic: {
      control: 'boolean',
      description: 'Italic text active state',
    },
    isStrike: {
      control: 'boolean',
      description: 'Strikethrough text active state',
    },
    isCode: {
      control: 'boolean',
      description: 'Inline code active state',
    },
    isH1: {
      control: 'boolean',
      description: 'Heading 1 active state',
    },
    isH2: {
      control: 'boolean',
      description: 'Heading 2 active state',
    },
    isBulletList: {
      control: 'boolean',
      description: 'Bullet list active state',
    },
    isOrderedList: {
      control: 'boolean',
      description: 'Ordered list active state',
    },
    isBlockquote: {
      control: 'boolean',
      description: 'Blockquote active state',
    },
    isCodeBlock: {
      control: 'boolean',
      description: 'Code block active state',
    },
  },
  args: {
    isDirty: false,
    canUndo: false,
    canRedo: false,
    isBold: false,
    isItalic: false,
    isStrike: false,
    isCode: false,
    isH1: false,
    isH2: false,
    isBulletList: false,
    isOrderedList: false,
    isBlockquote: false,
    isCodeBlock: false,
  },
};

export default meta;
type Story = StoryObj<NotesAppToolbarProps>;

/* ── Stories ──────────────────────────────────────────────────────────── */

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        id: 'win-notes',
        title: 'Notepad',
        content: 'notepad',
        fcIcon: 'FcEditImage',
        width: 700,
        height: 520,
        x: 0,
        y: 0,
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const WithContent: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        id: 'win-notes-content',
        title: 'Notepad',
        content: 'notepad',
        fcIcon: 'FcEditImage',
        width: 700,
        height: 520,
        x: 0,
        y: 0,
        contentData: { initialContent: fileWelcome.content ?? '' },
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const SmallWindow: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        id: 'win-notes-small',
        title: 'Notepad',
        content: 'notepad',
        fcIcon: 'FcEditImage',
        width: 360,
        height: 280,
        x: 0,
        y: 0,
        contentData: { initialContent: fileTodo.content ?? '' },
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const WithOpenFile: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        id: 'win-notes-open',
        title: 'welcome.md',
        content: 'notepad',
        fcIcon: 'FcEditImage',
        width: 700,
        height: 520,
        x: 0,
        y: 0,
        contentData: {
          fileId: 'file-welcome',
          initialName: 'welcome.md',
          initialContent: fileWelcome.content ?? '',
        },
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const ToolbarStates: Story = {
  render: args => (
    <AppWithPickerOpen
      win={makeWindow({
        id: 'win-notes-controls',
        title: 'NotesApp - Toolbar States',
        content: 'notepad',
        fcIcon: 'FcEditImage',
        width: 700,
        height: 520,
        x: 0,
        y: 0,
      })}
      fsNodes={fsNodes}
    >
      <MockToolbar {...args} />
    </AppWithPickerOpen>
  ),
};
