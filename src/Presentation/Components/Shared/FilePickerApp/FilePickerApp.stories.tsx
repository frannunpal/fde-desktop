import type { Meta, StoryObj } from '@storybook/react';
import FilePickerApp, { FilePickerModal, FileSaveModal } from './FilePickerApp';
import { makeWindow } from '@/Shared/Testing/Utils/makeWindow';
import AppWithPickerOpen from '@/Shared/Testing/Utils/AppWithPickerOpen';
import type { FolderNode } from '@/Shared/Interfaces/FolderNode';
import type { FileNode } from '@/Shared/Interfaces/FileNode';

const meta: Meta<typeof FilePickerApp> = {
  title: 'Common components/FilePicker',
  component: FilePickerApp,
  parameters: { layout: 'fullscreen' },
  args: {
    onConfirm: () => {},
    onCancel: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof FilePickerApp>;

/* ── Shared nodes ─────────────────────────────────────────────────────── */

const imagesFolder: FolderNode = {
  id: 'folder-images',
  name: 'Images',
  type: 'folder',
  parentId: null,
  children: ['file-wallpaper', 'file-wallpaper2'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const desktopFolder: FolderNode = {
  id: 'folder-desktop',
  name: 'Desktop',
  type: 'folder',
  parentId: null,
  children: ['file-cv'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const documentsFolder: FolderNode = {
  id: 'folder-documents',
  name: 'Documents',
  type: 'folder',
  parentId: null,
  children: ['file-notes', 'folder-projects'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const projectsFolder: FolderNode = {
  id: 'folder-projects',
  name: 'Projects',
  type: 'folder',
  parentId: 'folder-documents',
  children: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const wallpaper1: FileNode = {
  id: 'file-wallpaper',
  name: 'wallpaper.jpg',
  type: 'file',
  parentId: 'folder-images',
  content: '',
  mimeType: 'image/jpeg',
  url: `${import.meta.env.BASE_URL}Images/wallpaper.jpg`,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const wallpaper2: FileNode = {
  id: 'file-wallpaper2',
  name: 'wallpaper2.jpg',
  type: 'file',
  parentId: 'folder-images',
  content: '',
  mimeType: 'image/jpeg',
  url: `${import.meta.env.BASE_URL}Images/wallpaper2.jpg`,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const cvPdf: FileNode = {
  id: 'file-cv',
  name: 'CV_2026_English.pdf',
  type: 'file',
  parentId: 'folder-desktop',
  content: '',
  mimeType: 'application/pdf',
  url: `${import.meta.env.BASE_URL}Desktop/CV_2026_English.pdf`,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const notesFile: FileNode = {
  id: 'file-notes',
  name: 'notes.md',
  type: 'file',
  parentId: 'folder-documents',
  content: '# My Notes\n\nThis is a markdown file.',
  mimeType: 'text/markdown',
  url: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const fsNodes = [
  imagesFolder,
  desktopFolder,
  documentsFolder,
  projectsFolder,
  wallpaper1,
  wallpaper2,
  cvPdf,
  notesFile,
];

/* ── FilePicker Stories ───────────────────────────────────────────────── */

interface FilePickerStoryProps {
  acceptedMimeTypes?: string[];
  windowTitle: string;
  windowFcIcon: string;
}

const FilePickerStory = ({
  acceptedMimeTypes,
  windowTitle,
  windowFcIcon,
}: FilePickerStoryProps) => {
  return (
    <AppWithPickerOpen
      win={makeWindow({
        id: 'win-file-picker',
        title: windowTitle,
        content: 'files',
        fcIcon: windowFcIcon,
        width: 600,
        height: 400,
        x: 0,
        y: 0,
      })}
      fsNodes={fsNodes}
    >
      <FilePickerApp
        acceptedMimeTypes={acceptedMimeTypes}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    </AppWithPickerOpen>
  );
};

export const Default: Story = {
  render: () => <FilePickerStory windowTitle="Open File" windowFcIcon="FcFolder" />,
};

export const ImagesOnly: Story = {
  render: () => (
    <FilePickerStory
      acceptedMimeTypes={['image/*']}
      windowTitle="Open Image"
      windowFcIcon="FcPicture"
    />
  ),
};

export const PdfOnly: Story = {
  render: () => (
    <FilePickerStory
      acceptedMimeTypes={['application/pdf']}
      windowTitle="Open PDF"
      windowFcIcon="FcDocument"
    />
  ),
};

export const MarkdownOnly: Story = {
  render: () => (
    <FilePickerStory
      acceptedMimeTypes={['text/markdown', 'text/plain']}
      windowTitle="Open Markdown"
      windowFcIcon="FcDocument"
    />
  ),
};

/* ── Modal Stories (shown inside an app window) ────────────────────────── */

const ModalStoryWrapper = ({ children }: { children: React.ReactNode }) => (
  <AppWithPickerOpen
    win={makeWindow({
      id: 'win-with-modal',
      title: 'Notepad',
      content: 'notepad',
      fcIcon: 'FcEditImage',
      width: 700,
      height: 500,
    })}
    fsNodes={fsNodes}
  >
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: 'var(--mantine-color-gray-1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--mantine-color-dimmed)',
        fontSize: 14,
      }}
    >
      App content behind modal
      {children}
    </div>
  </AppWithPickerOpen>
);

export const ModalOpen: Story = {
  render: () => (
    <ModalStoryWrapper>
      <FilePickerModal
        opened={true}
        onConfirm={() => console.log('File selected')}
        onCancel={() => console.log('Cancelled')}
      />
    </ModalStoryWrapper>
  ),
};

export const ModalImagesOnly: Story = {
  render: () => (
    <ModalStoryWrapper>
      <FilePickerModal
        opened={true}
        acceptedMimeTypes={['image/*']}
        onConfirm={() => console.log('Image selected')}
        onCancel={() => console.log('Cancelled')}
      />
    </ModalStoryWrapper>
  ),
};

export const SaveModal: Story = {
  render: () => (
    <ModalStoryWrapper>
      <FileSaveModal
        opened={true}
        initialName="untitled.md"
        onConfirm={result => console.log('Save to:', result)}
        onCancel={() => console.log('Cancelled')}
      />
    </ModalStoryWrapper>
  ),
};

export const SaveModalWithInitialName: Story = {
  render: () => (
    <ModalStoryWrapper>
      <FileSaveModal
        opened={true}
        initialName="my-document.md"
        onConfirm={result => console.log('Save to:', result)}
        onCancel={() => console.log('Cancelled')}
      />
    </ModalStoryWrapper>
  ),
};
