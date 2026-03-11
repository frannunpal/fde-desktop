// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { createLocalStorageMock } from '@/Shared/Testing/__mocks__/localStorage.mock';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { resetDesktopStore } from '@/Shared/Testing/Utils/resetDesktopStore';

vi.mock('framer-motion', () => import('@/Shared/Testing/__mocks__/framer-motion.mock'));
vi.mock('@presentation/Hooks/useAppName', () => ({
  useAppName: (appId: string | undefined) => {
    if (!appId) return '';
    const names: Record<string, string> = {
      notepad: 'Notepad',
      uploader: 'Uploader',
      files: 'Files',
      settings: 'Settings',
      pdf: 'PDF Viewer',
      calendar: 'Calendar',
      storybook: 'Storybook',
      linkedin: 'LinkedIn',
      github: 'GitHub',
      'image-viewer': 'Image Viewer',
      'dos-emulator': 'DOS Emulator',
      doom: 'DOOM',
      terminal: 'Terminal',
      'device-info': 'Device Info',
    };
    return names[appId] ?? appId;
  },
}));

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

const { useDesktopStore } = await import('@presentation/Store/desktopStore');
const { default: Launcher } = await import('./Launcher');

describe('Launcher component', () => {
  beforeEach(() => {
    resetDesktopStore(useDesktopStore, localStorageMock);
  });

  it('should render the trigger button', () => {
    render(<Launcher />, { wrapper });
    expect(screen.getByLabelText('Launcher')).toBeInTheDocument();
  });

  it('should render a custom icon when fcIcon prop is provided', () => {
    render(<Launcher fcIcon="FcCustom" />, { wrapper });
    expect(screen.getByLabelText('Launcher')).toBeInTheDocument();
  });

  it('should not show the app panel by default', () => {
    render(<Launcher />, { wrapper });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should show the app panel when trigger is clicked', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu', { name: 'App launcher' })).toBeInTheDocument();
  });

  it('should list all available apps when open', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByLabelText('Notepad')).toBeInTheDocument();
    expect(screen.getByLabelText('Terminal')).toBeInTheDocument();
    expect(screen.getByLabelText('Files')).toBeInTheDocument();
    expect(screen.getByLabelText('Settings')).toBeInTheDocument();
  });

  it('should open a window and close the panel when an app is clicked', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    fireEvent.click(screen.getByLabelText('Notepad'));
    expect(useDesktopStore.getState().windows).toHaveLength(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should toggle the panel closed when trigger is clicked again', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should close the panel when clicking outside', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should close the panel when pressing Escape', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should not close the panel when clicking inside', () => {
    render(<Launcher />, { wrapper });
    fireEvent.click(screen.getByLabelText('Launcher'));
    fireEvent.mouseDown(screen.getByRole('menu'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('should set aria-expanded on the trigger reflecting panel state', () => {
    render(<Launcher />, { wrapper });
    const trigger = screen.getByLabelText('Launcher');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });
});
