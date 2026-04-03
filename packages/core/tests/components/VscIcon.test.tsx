// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import VscIcon from '../../src/components/Shared/VscIcon';

describe('VscIcon', () => {
  it('renders the icon after dynamic load', async () => {
    render(<VscIcon name="VscFolder" size={24} />);

    await waitFor(() => {
      expect(screen.getByTestId('icon-VscFolder')).toBeInTheDocument();
    });
  });

  it('renders nothing when name is empty', () => {
    const { container } = render(<VscIcon name="" />);
    expect(container.innerHTML).toBe('');
  });

  it('passes the size prop to the underlying icon', async () => {
    render(<VscIcon name="VscFolder" size={32} />);

    await waitFor(() => {
      expect(screen.getByTestId('icon-VscFolder')).toBeInTheDocument();
    });
    expect(screen.getByTestId('icon-VscFolder')).toHaveAttribute('data-size', '32');
  });

  it('uses default size of 20 when no size is provided', async () => {
    render(<VscIcon name="VscFolder" />);

    await waitFor(() => {
      expect(screen.getByTestId('icon-VscFolder')).toBeInTheDocument();
    });
    expect(screen.getByTestId('icon-VscFolder')).toHaveAttribute('data-size', '20');
  });

  it('passes the color prop to the underlying icon', async () => {
    render(<VscIcon name="VscFolder" color="#ff0000" />);

    await waitFor(() => {
      expect(screen.getByTestId('icon-VscFolder')).toBeInTheDocument();
    });
    expect(screen.getByTestId('icon-VscFolder')).toHaveAttribute('data-color', '#ff0000');
  });
});
