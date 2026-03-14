import type { Meta, StoryObj } from '@storybook/react-vite';
import PdfApp from './PdfApp';
import { makeWindow, AppWithPickerOpen, createDocumentFsNodes } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof PdfApp> = {
  title: 'Apps/PdfApp',
  component: PdfApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof PdfApp>;

export const Default: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'PDF Viewer',
        content: 'pdf',
        fcIcon: 'FcDocument',
        width: 780,
        height: 580,
        contentData: { src: `${import.meta.env.BASE_URL}Desktop/CV_2026_English.pdf` },
      })}
      fsNodes={createDocumentFsNodes()}
    />
  ),
};

export const NoFile: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'PDF Viewer',
        content: 'pdf',
        fcIcon: 'FcDocument',
        width: 780,
        height: 580,
      })}
      fsNodes={createDocumentFsNodes()}
    />
  ),
};
