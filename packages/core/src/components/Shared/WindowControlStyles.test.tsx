import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { createElement } from 'react';
import {
  defaultWindowControls,
  macosWindowControls,
  win93WindowControls,
  winXDWindowControls,
} from './WindowControlStyles';

const MantineWrapper = ({ children }: { children: React.ReactNode }) =>
  createElement(MantineProvider, null, children);

describe('defaultWindowControls', () => {
  describe('minimize', () => {
    it('should render with correct aria-label', () => {
      render(
        <MantineWrapper>{defaultWindowControls.minimize({ onClick: () => {} })}</MantineWrapper>,
      );
      expect(
        screen.getByRole('button', { name: 'common:windowControls.minimize' }),
      ).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      const onClick = vi.fn();
      render(<MantineWrapper>{defaultWindowControls.minimize({ onClick })}</MantineWrapper>);
      fireEvent.click(screen.getByRole('button', { name: 'common:windowControls.minimize' }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should stop mousedown propagation (prevent drag handle capture)', () => {
      const onClick = vi.fn();
      const parentMouseDown = vi.fn();
      render(
        <MantineWrapper>
          <div onMouseDown={parentMouseDown}>{defaultWindowControls.minimize({ onClick })}</div>
        </MantineWrapper>,
      );
      const btn = screen.getByRole('button', { name: 'common:windowControls.minimize' });
      fireEvent.mouseDown(btn);
      expect(parentMouseDown).not.toHaveBeenCalled();
    });

    it('should handle touch end events', () => {
      const onClick = vi.fn();
      render(<MantineWrapper>{defaultWindowControls.minimize({ onClick })}</MantineWrapper>);
      const btn = screen.getByRole('button', { name: 'common:windowControls.minimize' });
      fireEvent.touchEnd(btn);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should have touch-action: manipulation style', () => {
      render(
        <MantineWrapper>{defaultWindowControls.minimize({ onClick: () => {} })}</MantineWrapper>,
      );
      const btn = screen.getByRole('button', { name: 'common:windowControls.minimize' });
      expect(btn.style.touchAction).toBe('manipulation');
    });
  });

  describe('maximize', () => {
    it('should stop mousedown propagation', () => {
      const parentMouseDown = vi.fn();
      render(
        <MantineWrapper>
          <div onMouseDown={parentMouseDown}>
            {defaultWindowControls.maximize({ onClick: () => {}, isMaximized: false })}
          </div>
        </MantineWrapper>,
      );
      fireEvent.mouseDown(screen.getByRole('button', { name: 'Maximize' }));
      expect(parentMouseDown).not.toHaveBeenCalled();
    });

    it('should handle touch end events', () => {
      const onClick = vi.fn();
      render(
        <MantineWrapper>
          {defaultWindowControls.maximize({ onClick, isMaximized: false })}
        </MantineWrapper>,
      );
      fireEvent.touchEnd(screen.getByRole('button', { name: 'Maximize' }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('close', () => {
    it('should stop mousedown propagation', () => {
      const parentMouseDown = vi.fn();
      render(
        <MantineWrapper>
          <div onMouseDown={parentMouseDown}>
            {defaultWindowControls.close({ onClick: () => {} })}
          </div>
        </MantineWrapper>,
      );
      fireEvent.mouseDown(screen.getByRole('button', { name: 'common:windowControls.close' }));
      expect(parentMouseDown).not.toHaveBeenCalled();
    });

    it('should handle touch end events', () => {
      const onClick = vi.fn();
      render(<MantineWrapper>{defaultWindowControls.close({ onClick })}</MantineWrapper>);
      fireEvent.touchEnd(screen.getByRole('button', { name: 'common:windowControls.close' }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});

describe('macosWindowControls', () => {
  describe('minimize', () => {
    it('should stop mousedown propagation', () => {
      const parentMouseDown = vi.fn();
      render(
        <MantineWrapper>
          <div onMouseDown={parentMouseDown}>
            {macosWindowControls.minimize({ onClick: () => {} })}
          </div>
        </MantineWrapper>,
      );
      fireEvent.mouseDown(screen.getByRole('button', { name: 'common:windowControls.minimize' }));
      expect(parentMouseDown).not.toHaveBeenCalled();
    });

    it('should handle touch end events', () => {
      const onClick = vi.fn();
      render(<MantineWrapper>{macosWindowControls.minimize({ onClick })}</MantineWrapper>);
      fireEvent.touchEnd(screen.getByRole('button', { name: 'common:windowControls.minimize' }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should have touch-action: manipulation style', () => {
      render(
        <MantineWrapper>{macosWindowControls.minimize({ onClick: () => {} })}</MantineWrapper>,
      );
      const btn = screen.getByRole('button', { name: 'common:windowControls.minimize' });
      expect(btn.style.touchAction).toBe('manipulation');
    });
  });

  describe('close', () => {
    it('should stop mousedown propagation', () => {
      const parentMouseDown = vi.fn();
      render(
        <MantineWrapper>
          <div onMouseDown={parentMouseDown}>
            {macosWindowControls.close({ onClick: () => {} })}
          </div>
        </MantineWrapper>,
      );
      fireEvent.mouseDown(screen.getByRole('button', { name: 'common:windowControls.close' }));
      expect(parentMouseDown).not.toHaveBeenCalled();
    });

    it('should handle touch end events', () => {
      const onClick = vi.fn();
      render(<MantineWrapper>{macosWindowControls.close({ onClick })}</MantineWrapper>);
      fireEvent.touchEnd(screen.getByRole('button', { name: 'common:windowControls.close' }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});

describe('win93WindowControls', () => {
  describe('minimize', () => {
    it('should render with correct aria-label', () => {
      // Arrange & Act
      render(<>{win93WindowControls.minimize({ onClick: () => {} })}</>);

      // Assert
      expect(
        screen.getByRole('button', { name: 'common:windowControls.minimize' }),
      ).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      // Arrange
      const onClick = vi.fn();
      render(<>{win93WindowControls.minimize({ onClick })}</>);

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'common:windowControls.minimize' }));

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('maximize', () => {
    it('should show maximize icon when not maximized', () => {
      // Arrange & Act
      render(<>{win93WindowControls.maximize({ onClick: () => {}, isMaximized: false })}</>);

      // Assert
      expect(screen.getByRole('button', { name: 'Maximize' })).toBeInTheDocument();
    });

    it('should show restore icon when maximized', () => {
      // Arrange & Act
      render(<>{win93WindowControls.maximize({ onClick: () => {}, isMaximized: true })}</>);

      // Assert
      expect(screen.getByRole('button', { name: 'Restore' })).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      // Arrange
      const onClick = vi.fn();
      render(<>{win93WindowControls.maximize({ onClick, isMaximized: false })}</>);

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'Maximize' }));

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('close', () => {
    it('should render with correct aria-label', () => {
      // Arrange & Act
      render(<>{win93WindowControls.close({ onClick: () => {} })}</>);

      // Assert
      expect(
        screen.getByRole('button', { name: 'common:windowControls.close' }),
      ).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      // Arrange
      const onClick = vi.fn();
      render(<>{win93WindowControls.close({ onClick })}</>);

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'common:windowControls.close' }));

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});

describe('winXDWindowControls', () => {
  describe('minimize', () => {
    it('should render with correct aria-label', () => {
      // Arrange & Act
      render(<>{winXDWindowControls.minimize({ onClick: () => {} })}</>);

      // Assert
      expect(
        screen.getByRole('button', { name: 'common:windowControls.minimize' }),
      ).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      // Arrange
      const onClick = vi.fn();
      render(<>{winXDWindowControls.minimize({ onClick })}</>);

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'common:windowControls.minimize' }));

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('maximize', () => {
    it('should show maximize icon when not maximized', () => {
      // Arrange & Act
      render(<>{winXDWindowControls.maximize({ onClick: () => {}, isMaximized: false })}</>);

      // Assert
      expect(screen.getByRole('button', { name: 'Maximize' })).toBeInTheDocument();
    });

    it('should show restore icon when maximized', () => {
      // Arrange & Act
      render(<>{winXDWindowControls.maximize({ onClick: () => {}, isMaximized: true })}</>);

      // Assert
      expect(screen.getByRole('button', { name: 'Restore' })).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      // Arrange
      const onClick = vi.fn();
      render(<>{winXDWindowControls.maximize({ onClick, isMaximized: false })}</>);

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'Maximize' }));

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('close', () => {
    it('should render with correct aria-label', () => {
      // Arrange & Act
      render(<>{winXDWindowControls.close({ onClick: () => {} })}</>);

      // Assert
      expect(
        screen.getByRole('button', { name: 'common:windowControls.close' }),
      ).toBeInTheDocument();
    });

    it('should call onClick when clicked', () => {
      // Arrange
      const onClick = vi.fn();
      render(<>{winXDWindowControls.close({ onClick })}</>);

      // Act
      fireEvent.click(screen.getByRole('button', { name: 'common:windowControls.close' }));

      // Assert
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
