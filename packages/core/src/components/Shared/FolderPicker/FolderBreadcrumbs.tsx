import { type FC, memo } from 'react';
import { Text, Breadcrumbs, Anchor } from '@mantine/core';
import { buildBreadcrumbs } from '../../../utils/buildBreadcrumbs';
import type { FSNode } from '../../../types/FileSystemTypes';
import classes from '../FilePickerApp/FilePickerApp.module.css';

export interface FolderBreadcrumbsProps {
  currentFolderId: string | null;
  fsNodes: FSNode[];
  onNavigate: (id: string | null) => void;
}

interface BreadcrumbItem {
  id: string | null;
  name: string;
}

const FolderBreadcrumbsComponent: FC<FolderBreadcrumbsProps> = ({
  currentFolderId,
  fsNodes,
  onNavigate,
}) => {
  const crumbs: BreadcrumbItem[] = buildBreadcrumbs(currentFolderId, fsNodes);

  return (
    <div className={classes.breadcrumbBar}>
      <Breadcrumbs separator="›" classNames={{ separator: classes.breadcrumbSep }}>
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return isLast ? (
            <Text key={crumb.id ?? `root-${i}`} size="xs" fw={500}>
              {crumb.name}
            </Text>
          ) : (
            <Anchor key={crumb.id ?? `root-${i}`} size="xs" onClick={() => onNavigate(crumb.id)}>
              {crumb.name}
            </Anchor>
          );
        })}
      </Breadcrumbs>
    </div>
  );
};

export const FolderBreadcrumbs = memo(FolderBreadcrumbsComponent);
