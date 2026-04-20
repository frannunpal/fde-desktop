// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine } from '../../../test/Utils/renderWithMantine';
import { UnsavedChangesModal } from './UnsavedChangesModal';

const defaultProps = {
  opened: true,
  onCancel: vi.fn(),
  onDiscard: vi.fn(),
  onSave: vi.fn(),
};

describe('UnsavedChangesModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when opened=false', () => {
    // Act
    render(<UnsavedChangesModal {...defaultProps} opened={false} />, {
      wrapper: renderWithMantine,
    });

    // Assert — no dialog role rendered
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('renders the dialog when opened=true', () => {
    // Act
    render(<UnsavedChangesModal {...defaultProps} />, { wrapper: renderWithMantine });

    // Assert
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('has role="dialog" and aria-modal="true"', () => {
    // Act
    render(<UnsavedChangesModal {...defaultProps} />, { wrapper: renderWithMantine });

    // Assert
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it("renders Cancel, Don't Save and Save buttons", () => {
    // Act
    render(<UnsavedChangesModal {...defaultProps} />, { wrapper: renderWithMantine });

    // Assert
    expect(screen.getByText('window:unsavedModal.cancel')).toBeInTheDocument();
    expect(screen.getByText('window:unsavedModal.dontSave')).toBeInTheDocument();
    expect(screen.getByText('window:unsavedModal.save')).toBeInTheDocument();
  });

  it('calls onCancel when Cancel button is clicked', () => {
    // Arrange
    const onCancel = vi.fn();
    render(<UnsavedChangesModal {...defaultProps} onCancel={onCancel} />, {
      wrapper: renderWithMantine,
    });

    // Act
    fireEvent.click(screen.getByText('window:unsavedModal.cancel'));

    // Assert
    expect(onCancel).toHaveBeenCalledOnce();
    expect(defaultProps.onDiscard).not.toHaveBeenCalled();
    expect(defaultProps.onSave).not.toHaveBeenCalled();
  });

  it("calls onDiscard when Don't Save button is clicked", () => {
    // Arrange
    const onDiscard = vi.fn();
    render(<UnsavedChangesModal {...defaultProps} onDiscard={onDiscard} />, {
      wrapper: renderWithMantine,
    });

    // Act
    fireEvent.click(screen.getByText('window:unsavedModal.dontSave'));

    // Assert
    expect(onDiscard).toHaveBeenCalledOnce();
    expect(defaultProps.onCancel).not.toHaveBeenCalled();
    expect(defaultProps.onSave).not.toHaveBeenCalled();
  });

  it('calls onSave when Save button is clicked', () => {
    // Arrange
    const onSave = vi.fn();
    render(<UnsavedChangesModal {...defaultProps} onSave={onSave} />, {
      wrapper: renderWithMantine,
    });

    // Act
    fireEvent.click(screen.getByText('window:unsavedModal.save'));

    // Assert
    expect(onSave).toHaveBeenCalledOnce();
    expect(defaultProps.onCancel).not.toHaveBeenCalled();
    expect(defaultProps.onDiscard).not.toHaveBeenCalled();
  });

  it('does NOT call any callback when just rendered without interaction', () => {
    // Act
    render(<UnsavedChangesModal {...defaultProps} />, { wrapper: renderWithMantine });

    // Assert
    expect(defaultProps.onCancel).not.toHaveBeenCalled();
    expect(defaultProps.onDiscard).not.toHaveBeenCalled();
    expect(defaultProps.onSave).not.toHaveBeenCalled();
  });
});
