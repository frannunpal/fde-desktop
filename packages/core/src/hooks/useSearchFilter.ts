import { useMemo } from 'react';

export function useSearchFilter<T>(
  items: T[],
  searchQuery: string,
  getSearchableText: (item: T) => string | string[],
): T[] {
  return useMemo(() => {
    if (!searchQuery.trim()) {
      return items;
    }

    const query = searchQuery.toLowerCase().trim();
    return items.filter(item => {
      const texts = getSearchableText(item);

      if (Array.isArray(texts)) {
        return texts.some(text => text.toLowerCase().includes(query));
      }

      return texts.toLowerCase().includes(query);
    });
  }, [items, searchQuery, getSearchableText]);
}
