import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { win93WindowControls, winXDWindowControls } from './WindowControlStyles';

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
