// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NotSupportedPage } from './NotSupportedPage';
import { renderWithMantine } from '../../../test/Utils/renderWithMantine';

describe('NotSupportedPage', () => {
  it('should render the title', () => {
    render(
      renderWithMantine({
        children: (
          <NotSupportedPage testId="test-page" title="Test Title" messages={['Message 1']} />
        ),
      }),
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });

  it('should render all messages', () => {
    render(
      renderWithMantine({
        children: (
          <NotSupportedPage
            testId="test-page"
            title="Test Title"
            messages={['First message', 'Second message']}
          />
        ),
      }),
    );
    expect(screen.getByText('First message')).toBeInTheDocument();
    expect(screen.getByText('Second message')).toBeInTheDocument();
  });

  it('should use the provided test id', () => {
    render(
      renderWithMantine({
        children: <NotSupportedPage testId="custom-id" title="Title" messages={[]} />,
      }),
    );
    expect(screen.getByTestId('custom-id')).toBeInTheDocument();
  });
});
