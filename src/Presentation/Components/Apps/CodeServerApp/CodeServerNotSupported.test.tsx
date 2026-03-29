import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderWithMantine as wrapper } from '@/Shared/Testing/Utils/renderWithMantine';
import { CodeServerNotSupported } from './CodeServerNotSupported';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('CodeServerNotSupported', () => {
  it('should render the not-supported container', () => {
    render(<CodeServerNotSupported />, { wrapper });
    expect(screen.getByTestId('code-server-not-supported')).toBeInTheDocument();
  });

  it('should display the not available i18n key', () => {
    render(<CodeServerNotSupported />, { wrapper });
    expect(screen.getByText('codeServer.notAvailable')).toBeInTheDocument();
  });

  it('should display the not available message i18n key', () => {
    render(<CodeServerNotSupported />, { wrapper });
    expect(screen.getByText('codeServer.notAvailableMessage')).toBeInTheDocument();
  });

  it('should display the docker required i18n key', () => {
    render(<CodeServerNotSupported />, { wrapper });
    expect(screen.getByText('codeServer.dockerRequired')).toBeInTheDocument();
  });
});
