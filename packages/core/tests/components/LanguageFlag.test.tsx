// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LanguageFlag } from '../../src/components/Shared/LanguageFlag/LanguageFlag';

describe.skip('LanguageFlag', () => {
  it('renders UK flag for English', () => {
    render(<LanguageFlag lang="en" />);
    const flag = screen.getByTestId('flag-en');
    expect(flag).toBeDefined();
    expect(flag.getAttribute('aria-label')).toBe('English');
  });

  it('renders Spain flag for Spanish', () => {
    render(<LanguageFlag lang="es" />);
    const flag = screen.getByTestId('flag-es');
    expect(flag).toBeDefined();
    expect(flag.getAttribute('aria-label')).toBe('Español');
  });

  it('applies custom size', () => {
    render(<LanguageFlag lang="en" size={32} />);
    const flag = screen.getByTestId('flag-en');
    expect(flag.style.width).toBe('48px');
    expect(flag.style.height).toBe('32px');
  });

  it('uses default size of 20', () => {
    render(<LanguageFlag lang="en" />);
    const flag = screen.getByTestId('flag-en');
    expect(flag.style.width).toBe('30px');
    expect(flag.style.height).toBe('20px');
  });

  it('renders SVG with correct viewBox', () => {
    const { container } = render(<LanguageFlag lang="en" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 60 40');
  });
});
