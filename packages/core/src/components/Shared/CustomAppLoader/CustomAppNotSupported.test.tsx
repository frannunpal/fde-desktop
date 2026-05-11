// @vitest-environment jsdom
import '../../../test/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CustomAppNotSupported } from './CustomAppNotSupported';
import { renderWithMantine } from '../../../test/Utils/renderWithMantine';

describe('CustomAppNotSupported', () => {
  it('should render the info icon', () => {
    render(renderWithMantine({ children: <CustomAppNotSupported appId="test-app" /> }));
    expect(screen.getByText('common:customAppNotSupported.title')).toBeInTheDocument();
  });

  it('should display the app name in the message', () => {
    render(renderWithMantine({ children: <CustomAppNotSupported appId="my-custom-app" /> }));
    expect(screen.getByText(/my-custom-app/)).toBeInTheDocument();
  });

  it('should mention the Documentation folder', () => {
    render(renderWithMantine({ children: <CustomAppNotSupported appId="test-app" /> }));
    expect(screen.getByText(/Documentation/)).toBeInTheDocument();
  });

  it('should explain the limitation', () => {
    render(renderWithMantine({ children: <CustomAppNotSupported appId="test-app" /> }));
    expect(screen.getByText(/does not currently allow creating your own apps/)).toBeInTheDocument();
  });
});
