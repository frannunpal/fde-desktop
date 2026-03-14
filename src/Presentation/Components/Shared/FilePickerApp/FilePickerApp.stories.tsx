import type { Meta, StoryObj } from '@storybook/react-vite';
import FilePickerApp, { FilePickerModal, FileSaveModal } from './FilePickerApp';
import { makeWindow, AppWithPickerOpen, createFullFsNodes } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof FilePickerApp> = {
  title: 'Shared/FilePicker',
  component: FilePickerApp,
  parameters: { layout: 'fullscreen' },
  args: {
    onConfirm: () => {},
    onCancel: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof FilePickerApp>;

const fsNodes = createFullFsNodes();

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
        title: windowTitle,
        content: 'files',
        fcIcon: windowFcIcon,
        width: 600,
        height: 400,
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

/* ── Modal Stories (shown inside an app window) ──────────────────────────── */

const ModalStoryWrapper = ({ children }: { children: React.ReactNode }) => (
  <AppWithPickerOpen
    win={makeWindow({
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
      <FilePickerModal opened={true} onConfirm={() => {}} onCancel={() => {}} />
    </ModalStoryWrapper>
  ),
};

export const ModalImagesOnly: Story = {
  render: () => (
    <ModalStoryWrapper>
      <FilePickerModal
        opened={true}
        acceptedMimeTypes={['image/*']}
        onConfirm={() => {}}
        onCancel={() => {}}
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
        onConfirm={() => {}}
        onCancel={() => {}}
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
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    </ModalStoryWrapper>
  ),
};
