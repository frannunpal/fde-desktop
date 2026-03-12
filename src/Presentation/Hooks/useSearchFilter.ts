import { useMemo } from 'react';

export function useSearchFilter<T>(
  items: T[],
  searchQuery: string,
  getSearchableText: (item: T) => string,
): T[] {
  return useMemo(() => {
    if (!searchQuery.trim()) {
      return items;
    }

    const query = searchQuery.toLowerCase().trim();
    return items.filter(item => {
      const text = getSearchableText(item).toLowerCase();
      return text.includes(query);
    });
  }, [items, searchQuery, getSearchableText]);
}
