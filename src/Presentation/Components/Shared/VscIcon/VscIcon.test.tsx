import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import VscIcon from './VscIcon';

const FakeIcon = (props: Record<string, unknown>) => <svg data-testid="vsc-icon" {...props} />;

vi.mock('react-icons/vsc', () => ({
  VscFolder: FakeIcon,
}));

describe('VscIcon', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the icon after dynamic load', async () => {
    render(<VscIcon name="VscFolder" size={24} />);

    await waitFor(() => {
      expect(screen.getByTestId('vsc-icon')).toBeInTheDocument();
    });
  });

  it('renders nothing when name is empty', () => {
    const { container } = render(<VscIcon name="" />);
    expect(container.innerHTML).toBe('');
  });

  it('passes the size prop to the underlying icon', async () => {
    render(<VscIcon name="VscFolder" size={32} />);

    await waitFor(() => {
      expect(screen.getByTestId('vsc-icon')).toBeInTheDocument();
    });
    expect(screen.getByTestId('vsc-icon')).toHaveAttribute('size', '32');
  });

  it('uses default size of 20 when no size is provided', async () => {
    render(<VscIcon name="VscFolder" />);

    await waitFor(() => {
      expect(screen.getByTestId('vsc-icon')).toBeInTheDocument();
    });
    expect(screen.getByTestId('vsc-icon')).toHaveAttribute('size', '20');
  });

  it('passes the color prop to the underlying icon', async () => {
    render(<VscIcon name="VscFolder" color="#ff0000" />);

    await waitFor(() => {
      expect(screen.getByTestId('vsc-icon')).toBeInTheDocument();
    });
    expect(screen.getByTestId('vsc-icon')).toHaveAttribute('color', '#ff0000');
  });
});
