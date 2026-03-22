// @vitest-environment jsdom
import '@/Shared/Testing/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DynamicAppNotSupported } from './DynamicAppNotSupported';
import { renderWithMantine } from '@/Shared/Testing/Utils/renderWithMantine';

describe('DynamicAppNotSupported', () => {
  it('should render the info icon', () => {
    render(renderWithMantine({ children: <DynamicAppNotSupported appId="test-app" /> }));
    expect(screen.getByText('Dynamic Apps Not Available')).toBeInTheDocument();
  });

  it('should display the app name in the message', () => {
    render(renderWithMantine({ children: <DynamicAppNotSupported appId="my-custom-app" /> }));
    expect(screen.getByText(/my-custom-app/)).toBeInTheDocument();
  });

  it('should mention the Documentation folder', () => {
    render(renderWithMantine({ children: <DynamicAppNotSupported appId="test-app" /> }));
    expect(screen.getByText(/Documentation/)).toBeInTheDocument();
  });

  it('should explain the limitation', () => {
    render(renderWithMantine({ children: <DynamicAppNotSupported appId="test-app" /> }));
    expect(screen.getByText(/does not currently allow creating your own apps/)).toBeInTheDocument();
  });
});
