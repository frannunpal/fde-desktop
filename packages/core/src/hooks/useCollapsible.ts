import { useState, useCallback } from 'react';

export function useCollapsible(initialExpanded?: Set<string>) {
  const [expanded, setExpanded] = useState<Set<string>>(initialExpanded ?? new Set());

  const toggle = useCallback((id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const expand = useCallback((id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const collapse = useCallback((id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const expandAll = useCallback((ids: string[]) => {
    setExpanded(new Set(ids));
  }, []);

  const collapseAll = useCallback(() => {
    setExpanded(new Set());
  }, []);

  const reset = useCallback(() => {
    setExpanded(new Set());
  }, []);

  const isExpanded = useCallback((id: string) => expanded.has(id), [expanded]);

  return {
    expanded,
    toggle,
    expand,
    collapse,
    expandAll,
    collapseAll,
    reset,
    isExpanded,
  };
}
