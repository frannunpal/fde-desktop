// @vitest-environment jsdom
import { describe, it, vi, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ExternalLinkApp from './ExternalLinkApp';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import type { ExternalLinkAppConfig } from './ExternalLinkApp';
import { createMockWindowEntity } from '../../../test/Utils/makeWindowEntity';
import { renderWithMantine } from '../../../test/Utils/renderWithMantine';

vi.mock('@presentation/Hooks/useFiIcon', () => ({
  useFiIconElement: () => null,
}));

const defaultConfig: ExternalLinkAppConfig = {
  icon: 'FiGithub',
  iconColor: '#000',
  title: 'Test App',
  url: 'https://example.com',
  buttonLabel: 'Open Test Profile',
};

const renderExternalLinkApp = (props: Partial<WindowContentProps> = {}, config = defaultConfig) => {
  return render(renderWithMantine({ children: <ExternalLinkApp {...props} config={config} /> }));
};

const createProps = (overrides: Partial<WindowContentProps> = {}): WindowContentProps => ({
  window: createMockWindowEntity(),
  ...overrides,
});

describe('ExternalLinkApp', () => {
  it('renders title and description', () => {
    renderExternalLinkApp(createProps());
    expect(screen.getByText('Test App')).toBeInTheDocument();
    expect(screen.getByText(/Test App blocks embedding/)).toBeInTheDocument();
  });

  it('renders button with correct label', () => {
    renderExternalLinkApp(createProps());
    expect(screen.getByText('Open Test Profile')).toBeInTheDocument();
  });

  it('renders custom description when provided', () => {
    const config = { ...defaultConfig, description: 'Custom description' };
    renderExternalLinkApp(createProps(), config);
    expect(screen.getByText(/Custom description/)).toBeInTheDocument();
  });

  it('calls notifyReady with openInBrowser function', () => {
    const notifyReady = vi.fn();
    renderExternalLinkApp(createProps({ notifyReady }));
    expect(notifyReady).toHaveBeenCalled();
    const call = notifyReady.mock.calls[0][0];
    expect(call.openInBrowser).toBeInstanceOf(Function);
  });
});
