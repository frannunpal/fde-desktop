import { useMemo } from 'react';

interface FuzzyResult<T> {
  item: T;
  score: number;
}

/**
 * Simple fuzzy match: checks if all characters of `pattern` appear in `str`
 * in order. Scores consecutive matches and early positions higher.
 * Returns { matched: boolean, score: number }
 */
function fuzzyMatch(pattern: string, str: string): { matched: boolean; score: number } {
  const p = pattern.toLowerCase();
  const s = str.toLowerCase();

  let patternIdx = 0;
  let score = 0;
  let consecutiveBonus = 0;

  for (let i = 0; i < s.length && patternIdx < p.length; i++) {
    if (s[i] === p[patternIdx]) {
      consecutiveBonus += 1 + consecutiveBonus;
      score += consecutiveBonus;
      // Favour matches at word start or after separator
      if (i === 0 || s[i - 1] === ' ' || s[i - 1] === '-' || s[i - 1] === '_') {
        score += 3;
      }
      patternIdx++;
    } else {
      consecutiveBonus = 0;
    }
  }

  return { matched: patternIdx === p.length, score };
}

export function useSearchFilter<T>(
  items: T[],
  searchQuery: string,
  getSearchableText: (item: T) => string | string[],
  useFuzzy = true,
): T[] {
  return useMemo(() => {
    if (!searchQuery.trim()) {
      return items;
    }

    const query = searchQuery.toLowerCase().trim();

    if (!useFuzzy) {
      // Exact substring fallback (original behaviour)
      return items.filter(item => {
        const texts = getSearchableText(item);
        if (Array.isArray(texts)) {
          return texts.some(text => text.toLowerCase().includes(query));
        }
        return texts.toLowerCase().includes(query);
      });
    }

    // Fuzzy matching with scoring
    const results: FuzzyResult<T>[] = [];

    for (const item of items) {
      const texts = getSearchableText(item);
      const searchTexts = Array.isArray(texts) ? texts : [texts];

      let bestScore = 0;
      for (const text of searchTexts) {
        const result = fuzzyMatch(query, text);
        if (result.matched && result.score > bestScore) {
          bestScore = result.score;
        }
      }

      if (bestScore > 0) {
        results.push({ item, score: bestScore });
      }
    }

    // Sort by score descending, stable
    return results.sort((a, b) => b.score - a.score).map(r => r.item);
  }, [items, searchQuery, getSearchableText, useFuzzy]);
}
