// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import DownloadProgress from './DownloadProgress';
import type { DownloadState } from '@presentation/Hooks/useDownload';

vi.mock('react-icons/fc', () => ({
  FcProcess: () => <span data-testid="process-icon">Process</span>,
}));

const idle: DownloadState = { status: 'idle', loaded: 0, total: null, percent: null, error: null };
const downloading: DownloadState = {
  status: 'downloading',
  loaded: 512 * 1024,
  total: 1024 * 1024,
  percent: 50,
  error: null,
};
const downloadingUnknownSize: DownloadState = {
  status: 'downloading',
  loaded: 300 * 1024,
  total: null,
  percent: null,
  error: null,
};
const done: DownloadState = {
  status: 'done',
  loaded: 1024 * 1024,
  total: 1024 * 1024,
  percent: 100,
  error: null,
};

describe('DownloadProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when status is idle', () => {
    render(<DownloadProgress state={idle} />, { wrapper });
    expect(screen.queryByTestId('process-icon')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('renders spinner with file size when downloading', () => {
    render(<DownloadProgress state={downloading} />, { wrapper });
    expect(screen.getByTestId('process-icon')).toBeInTheDocument();
    expect(screen.getByText(/512.*1024.*KB/)).toBeInTheDocument();
  });

  it('renders spinner when downloading without known total', () => {
    render(<DownloadProgress state={downloadingUnknownSize} />, { wrapper });
    expect(screen.getByTestId('process-icon')).toBeInTheDocument();
    expect(screen.getByText('300.0 KB')).toBeInTheDocument();
  });

  it('renders spinner initially when done, then progress bar after delay', () => {
    render(<DownloadProgress state={done} minDisplayTime={100} />, { wrapper });

    expect(screen.getByTestId('process-icon')).toBeInTheDocument();

    act(() => {
      vi.runAllTimers();
    });

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
