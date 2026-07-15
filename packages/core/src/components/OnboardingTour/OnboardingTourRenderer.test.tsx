// @vitest-environment jsdom
import '../../test/__mocks__/jsdom-setup';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { OnboardingTourRenderer } from './OnboardingTourRenderer';

// Mock the onboarding store
vi.mock('../../stores/onboardingStore', () => ({
  isTourCompleted: vi.fn(() => false),
  markTourCompleted: vi.fn(),
}));

const mockSteps = [
  {
    id: '[data-testid="hero"]',
    title: 'Welcome',
    content: 'This is the welcome section.',
  },
  {
    id: '[data-testid="skills"]',
    title: 'Skills',
    content: 'Here are my skills.',
  },
];

describe('OnboardingTourRenderer', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('should render nothing when tour is not active (no autoStart)', () => {
    const { container } = render(
      <OnboardingTourRenderer appId="test-app" steps={mockSteps} autoStart={false} />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('should render popover when active with autoStart', async () => {
    // Target element must exist in DOM for querySelector to find it
    const heroEl = document.createElement('div');
    heroEl.setAttribute('data-testid', 'hero');
    document.body.appendChild(heroEl);

    render(<OnboardingTourRenderer appId="test-app" steps={mockSteps} autoStart />);

    // Wait for portal content to appear (rendered via setTimeout in component)
    await waitFor(() => {
      expect(screen.getByText('Welcome')).toBeInTheDocument();
    });
    expect(screen.getByText('This is the welcome section.')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
  });

  it('should render Prev disabled on first step', async () => {
    const heroEl = document.createElement('div');
    heroEl.setAttribute('data-testid', 'hero');
    document.body.appendChild(heroEl);

    render(<OnboardingTourRenderer appId="test-app" steps={mockSteps} autoStart />);

    await waitFor(() => {
      expect(screen.getByText('Prev')).toBeDisabled();
    });
  });

  it('should render Done on last step', async () => {
    const heroEl = document.createElement('div');
    heroEl.setAttribute('data-testid', 'hero');
    document.body.appendChild(heroEl);

    render(<OnboardingTourRenderer appId="test-app" steps={[mockSteps[0]]} autoStart />);

    await waitFor(() => {
      expect(screen.getByText('Done')).toBeInTheDocument();
    });
  });

  it('should render nothing when steps are empty', () => {
    const { container } = render(<OnboardingTourRenderer appId="test-app" steps={[]} autoStart />);
    expect(container.innerHTML).toBe('');
  });

  it('should render portal to document.body', async () => {
    const heroEl = document.createElement('div');
    heroEl.setAttribute('data-testid', 'hero');
    document.body.appendChild(heroEl);

    render(<OnboardingTourRenderer appId="test-app" steps={[mockSteps[0]]} autoStart />);

    await waitFor(() => {
      // Portal renders to document.body with z-index 10000
      const portalContent = document.body.querySelector('[style*="z-index: 10000"]');
      expect(portalContent).not.toBeNull();
    });
  });
});
