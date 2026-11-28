import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { hasTmdbToken, tmdb } from '@/api/tmdb';
import { useSeenKeys, useWatched } from '@/db/hooks';
import { titleKey, type Title } from '@/types/media';

/** How many recent watches seed the recommendations. */
const SEED_COUNT = 8;

export type Recommendation = Title & { score: number; because: string[] };

/**
 * "For you": TMDB recommendations for the most recently watched titles, merged.
 * A title recommended by several seeds ranks higher; ties break on TMDB rating.
 * Anything already watched, on the watchlist, or skipped is filtered out.
 */
export function useRecommendations() {
  const watched = useWatched();
  const seen = useSeenKeys();
  const seeds = useMemo(() => (watched.data ?? []).slice(0, SEED_COUNT), [watched.data]);

  const results = useQueries({
    queries: seeds.map((s) => ({
      queryKey: ['tmdb', 'recommendations', s.mediaType, s.id],
      queryFn: () => tmdb.recommendations(s.mediaType, s.id),
      enabled: hasTmdbToken,
      staleTime: 1000 * 60 * 60 * 6,
    })),
  });

  const data = useMemo(() => {
    const seenKeys = seen.data ?? new Set<string>();
    const merged = new Map<string, Recommendation>();
    results.forEach((r, i) => {
      const seed = seeds[i];
      r.data?.results.forEach((t, rank) => {
        const k = titleKey(t);
        if (seenKeys.has(k)) return;
        // Earlier results from TMDB are more relevant; weight them a bit more.
        const weight = 1 + (20 - Math.min(rank, 20)) / 20;
        const existing = merged.get(k);
        if (existing) {
          existing.score += weight;
          if (seed && !existing.because.includes(seed.title)) existing.because.push(seed.title);
        } else {
          merged.set(k, { ...t, score: weight, because: seed ? [seed.title] : [] });
        }
      });
    });
    return [...merged.values()].sort((a, b) => b.score - a.score || b.voteAverage - a.voteAverage);
  }, [results, seeds, seen.data]);

  return {
    data,
    hasSeeds: seeds.length > 0,
    isLoading: watched.isPending || seen.isPending || results.some((r) => r.isPending && r.fetchStatus !== 'idle'),
    error: results.find((r) => r.error)?.error ?? null,
  };
}
