import { describe, it, expect } from 'vitest';
import { buildBreadcrumbs } from './buildBreadcrumbs';
import type { FSNode } from '../types';

const makeFolder = (id: string, name: string, parentId: string | null): FSNode =>
  ({
    id,
    name,
    type: 'folder',
    parentId,
    createdAt: new Date(),
    updatedAt: new Date(),
  }) as FSNode;

describe('buildBreadcrumbs', () => {
  it('returns only Home crumb when currentFolderId is null', () => {
    // Arrange
    const nodes: FSNode[] = [];

    // Act
    const crumbs = buildBreadcrumbs(null, nodes);

    // Assert
    expect(crumbs).toHaveLength(1);
    expect(crumbs[0]).toEqual({ id: null, name: 'Home' });
  });

  it('returns Home + folder crumb for a root-level folder', () => {
    // Arrange
    const nodes: FSNode[] = [makeFolder('1', 'Documents', null)];

    // Act
    const crumbs = buildBreadcrumbs('1', nodes);

    // Assert
    expect(crumbs).toHaveLength(2);
    expect(crumbs[0]).toEqual({ id: null, name: 'Home' });
    expect(crumbs[1]).toEqual({ id: '1', name: 'Documents' });
  });

  it('returns full path for a deeply nested folder', () => {
    // Arrange
    const nodes: FSNode[] = [
      makeFolder('1', 'Documents', null),
      makeFolder('2', 'Work', '1'),
      makeFolder('3', 'Projects', '2'),
    ];

    // Act
    const crumbs = buildBreadcrumbs('3', nodes);

    // Assert
    expect(crumbs).toHaveLength(4);
    expect(crumbs[0]).toEqual({ id: null, name: 'Home' });
    expect(crumbs[1]).toEqual({ id: '1', name: 'Documents' });
    expect(crumbs[2]).toEqual({ id: '2', name: 'Work' });
    expect(crumbs[3]).toEqual({ id: '3', name: 'Projects' });
  });

  it('stops traversal if a node is not found (broken tree)', () => {
    // Arrange: node '3' references parent '99' which does not exist
    const nodes: FSNode[] = [makeFolder('3', 'Orphan', '99')];

    // Act
    const crumbs = buildBreadcrumbs('3', nodes);

    // Assert: returns Home + the orphan node (trail built up to first missing parent)
    expect(crumbs).toHaveLength(2);
    expect(crumbs[1]).toEqual({ id: '3', name: 'Orphan' });
  });

  it('ignores nodes not in the ancestor path', () => {
    // Arrange: sibling folder that should not appear in crumbs
    const nodes: FSNode[] = [
      makeFolder('1', 'Documents', null),
      makeFolder('2', 'Work', '1'),
      makeFolder('3', 'Photos', '1'), // sibling of Work
    ];

    // Act
    const crumbs = buildBreadcrumbs('2', nodes);

    // Assert: Photos should not appear
    expect(crumbs).toHaveLength(3);
    expect(crumbs.map(c => c.name)).toEqual(['Home', 'Documents', 'Work']);
  });
});
