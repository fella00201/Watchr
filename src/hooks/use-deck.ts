import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { hasTmdbToken, tmdb, type Page } from '@/api/tmdb';
import { useSeenKeys } from '@/db/hooks';
import type { DeckFilter } from '@/store/filters';
import { titleKey, type Title } from '@/types/media';

const PREFETCH_WHEN_BELOW = 5;

function fetchPage(filter: DeckFilter, page: number): Promise<Page> {
  switch (filter) {
    case 'movie':
      return tmdb.trending('movie', page);
    case 'series':
      return tmdb.trending('tv', page);
    case 'anime':
      return tmdb.anime(page);
    default:
      return tmdb.trendingAll(page);
  }
}

/**
 * Cards for the swipe deck: TMDB pages for the active filter, minus anything the
 * user already acted on (plus `dismissed`, for swipes the DB hasn't confirmed yet).
 * Fetches the next page automatically when the deck runs low.
 */
export function useDeck(filter: DeckFilter, dismissed: ReadonlySet<string>) {
  const seen = useSeenKeys();

  const query = useInfiniteQuery({
    queryKey: ['tmdb', 'deck', filter],
    queryFn: ({ pageParam }) => fetchPage(filter, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    enabled: hasTmdbToken,
    staleTime: 1000 * 60 * 30,
  });

  const cards = useMemo(() => {
    const seenKeys = seen.data ?? new Set<string>();
    const out: Title[] = [];
    const unique = new Set<string>();
    for (const page of query.data?.pages ?? []) {
      for (const t of page.results) {
        const k = titleKey(t);
        if (unique.has(k) || seenKeys.has(k) || dismissed.has(k)) continue;
        // "Series" excludes anime so the two filters don't overlap.
        if (filter === 'series' && t.kind !== 'series') continue;
        unique.add(k);
        out.push(t);
      }
    }
    return out;
  }, [query.data, seen.data, dismissed, filter]);

  const { hasNextPage, isFetchingNextPage, fetchNextPage, isSuccess } = query;
  useEffect(() => {
    if (isSuccess && seen.isSuccess && cards.length < PREFETCH_WHEN_BELOW && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [cards.length, hasNextPage, isFetchingNextPage, fetchNextPage, isSuccess, seen.isSuccess]);

  return {
    cards,
    isLoading: query.isPending || seen.isPending,
    error: query.error,
    refetch: query.refetch,
    exhausted: isSuccess && !hasNextPage && cards.length === 0,
  };
}
