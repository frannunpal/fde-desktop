import type { FC, ReactNode } from 'react';
import { UnstyledButton, Text } from '@mantine/core';
import { useVscIconElement } from '@presentation/Hooks/useVscIcon';
import AppIcon from '@presentation/Components/Shared/AppIcon/AppIcon';
import classes from './CollapsibleSection.module.css';

interface CollapsibleSectionProps {
  title: string;
  fcIcon?: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
  'aria-label'?: string;
}

const CollapsibleSection: FC<CollapsibleSectionProps> = ({
  title,
  fcIcon = 'FcFolder',
  expanded,
  onToggle,
  children,
  className,
  'aria-label': ariaLabel,
}) => {
  const expandIcon = useVscIconElement(expanded ? 'VscRemove' : 'VscAdd', {
    size: 14,
    className: classes.expandIcon,
  });

  return (
    <div className={className}>
      <UnstyledButton
        className={classes.header}
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={ariaLabel ?? title}
      >
        <span className={classes.iconContainer}>{expandIcon}</span>
        <span className={classes.icon}>
          <AppIcon fcIcon={fcIcon} size={16} />
        </span>
        <Text size="sm" fw={500} className={classes.title}>
          {title}
        </Text>
      </UnstyledButton>
      {expanded && <div className={classes.content}>{children}</div>}
    </div>
  );
};

export default CollapsibleSection;
