// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { renderWithMantine as wrapper } from '../../src/test/Utils/renderWithMantine';
import CollapsibleSection from '../../src/components/Shared/CollapsibleSection/CollapsibleSection';

vi.mock('../../src/hooks/useDynamicIcon', () => ({
  useVscIconElement: (name: string, props: Record<string, unknown>) => (
    <span data-testid={`icon-vsc-${name}`} {...props} />
  ),
}));

vi.mock('../../src/components/Shared/AppIcon', () => ({
  default: ({ fcIcon }: { fcIcon?: string }) => {
    if (!fcIcon) return null;
    if (fcIcon.startsWith('Vsc')) {
      return <span data-testid={`icon-vsc-${fcIcon}`} />;
    }
    return <span data-testid={`icon-fc-${fcIcon}`} />;
  },
}));

describe.skip('CollapsibleSection', () => {
  it('should render with title', () => {
    render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByText('Test Section')).toBeInTheDocument();
  });

  it('should render children when expanded', () => {
    render(
      <CollapsibleSection title="Test Section" expanded onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByText('Child content')).toBeInTheDocument();
  });

  it('should not render children when collapsed', () => {
    render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.queryByText('Child content')).not.toBeInTheDocument();
  });

  it('should call onToggle when header is clicked', () => {
    const onToggle = vi.fn();
    render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={onToggle}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    fireEvent.click(screen.getByText('Test Section'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('should have aria-expanded attribute reflecting state', () => {
    const { rerender } = render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');

    rerender(
      <CollapsibleSection title="Test Section" expanded onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  });

  it('should use custom aria-label when provided', () => {
    render(
      <CollapsibleSection
        title="Test Section"
        aria-label="Custom Label"
        expanded={false}
        onToggle={() => {}}
      >
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Custom Label');
  });

  it('should use title as aria-label when not provided', () => {
    render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Test Section');
  });

  it('should render with custom className', () => {
    render(
      <CollapsibleSection
        title="Test Section"
        expanded={false}
        onToggle={() => {}}
        className="custom-class"
      >
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    const section = document.querySelector('.custom-class');
    expect(section).toBeInTheDocument();
  });

  it('should render VscAdd icon when collapsed', () => {
    render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByTestId('icon-vsc-VscAdd')).toBeInTheDocument();
  });

  it('should render VscRemove icon when expanded', () => {
    render(
      <CollapsibleSection title="Test Section" expanded onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByTestId('icon-vsc-VscRemove')).toBeInTheDocument();
  });

  it('should render folder icon by default', () => {
    render(
      <CollapsibleSection title="Test Section" expanded={false} onToggle={() => {}}>
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByTestId('icon-fc-FcFolder')).toBeInTheDocument();
  });

  it('should render custom icon when fcIcon is provided', () => {
    render(
      <CollapsibleSection
        title="Test Section"
        fcIcon="FcGamepad"
        expanded={false}
        onToggle={() => {}}
      >
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByTestId('icon-fc-FcGamepad')).toBeInTheDocument();
  });

  it('should render Vsc icon when fcIcon starts with Vsc', () => {
    render(
      <CollapsibleSection
        title="Test Section"
        fcIcon="VscGame"
        expanded={false}
        onToggle={() => {}}
      >
        <div>Child content</div>
      </CollapsibleSection>,
      { wrapper },
    );

    expect(screen.getByTestId('icon-vsc-VscGame')).toBeInTheDocument();
  });
});
