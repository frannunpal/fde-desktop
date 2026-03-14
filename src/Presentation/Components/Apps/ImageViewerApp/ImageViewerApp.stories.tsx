import type { Meta, StoryObj } from '@storybook/react-vite';
import ImageViewerApp from './ImageViewerApp';
import { makeWindow, AppWithPickerOpen, createImageFsNodes } from '@/Shared/Testing/Storybook';

const meta: Meta<typeof ImageViewerApp> = {
  title: 'Apps/ImageViewerApp',
  component: ImageViewerApp,
  parameters: { layout: 'fullscreen' },
};

export default meta;
type Story = StoryObj<typeof ImageViewerApp>;

const fsNodes = createImageFsNodes();

export const WithImage: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Image Viewer',
        content: 'image-viewer',
        fcIcon: 'FcPicture',
        width: 700,
        height: 520,
        contentData: { src: `${import.meta.env.BASE_URL}Images/wallpaper.jpg` },
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const NoImage: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Image Viewer',
        content: 'image-viewer',
        fcIcon: 'FcPicture',
        width: 700,
        height: 520,
      })}
      fsNodes={fsNodes}
    />
  ),
};

export const SmallWindow: Story = {
  render: () => (
    <AppWithPickerOpen
      win={makeWindow({
        title: 'Image Viewer',
        content: 'image-viewer',
        fcIcon: 'FcPicture',
        width: 300,
        height: 200,
        contentData: { src: `${import.meta.env.BASE_URL}Images/wallpaper.jpg` },
      })}
      fsNodes={fsNodes}
    />
  ),
};
