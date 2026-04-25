import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider, createTheme } from '@mantine/core';
import SkinCard from './SkinCard';
import type { FdeSkin } from '../../../interfaces';

const testSkin: FdeSkin = {
  id: 'test-skin',
  name: 'Test Skin',
  mode: 'dark',
  colors: {
    desktop: '#1a1a1a',
    taskbar: '#2a2a2a',
    window: '#3a3a3a',
    accent: '#4a4a4a',
  },
};

const renderWithMantine = (ui: React.ReactNode) => {
  return render(
    <MantineProvider theme={createTheme({})} forceColorScheme="dark">
      {ui}
    </MantineProvider>,
  );
};

describe('SkinCard', () => {
  it('should render skin name', () => {
    renderWithMantine(<SkinCard skin={testSkin} isActive={false} onClick={() => {}} />);
    expect(screen.getByText('Test Skin')).toBeInTheDocument();
  });

  it('should show active state when isActive is true', () => {
    renderWithMantine(<SkinCard skin={testSkin} isActive={true} onClick={() => {}} />);
    const card = screen.getByRole('button');
    expect(card).toHaveAttribute('data-active', 'true');
  });

  it('should call onClick when clicked', () => {
    const handleClick = vi.fn();
    renderWithMantine(<SkinCard skin={testSkin} isActive={false} onClick={handleClick} />);

    const card = screen.getByRole('button');
    fireEvent.click(card);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('should display default skin correctly', () => {
    const defaultSkin: FdeSkin = {
      id: 'default',
      name: 'Default',
      mode: 'light',
    };

    renderWithMantine(<SkinCard skin={defaultSkin} isActive={true} onClick={() => {}} />);
    expect(screen.getByText('Default')).toBeInTheDocument();
  });
});
