import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import type { MediaType, SwipeAction, Title } from '@/types/media';

import { applyAction, getStatus, listSeenKeys, listWatched, listWatchlist, removeFrom } from './queries';

/** All local-DB query keys start with 'db' so one invalidation refreshes every list. */
export const dbKeys = {
  all: ['db'] as const,
  watched: ['db', 'watched'] as const,
  watchlist: ['db', 'watchlist'] as const,
  seen: ['db', 'seen'] as const,
  status: (mediaType: MediaType, id: number) => ['db', 'status', mediaType, id] as const,
};

export function useWatched() {
  const db = useSQLiteContext();
  return useQuery({ queryKey: dbKeys.watched, queryFn: () => listWatched(db) });
}

export function useWatchlist() {
  const db = useSQLiteContext();
  return useQuery({ queryKey: dbKeys.watchlist, queryFn: () => listWatchlist(db) });
}

export function useSeenKeys() {
  const db = useSQLiteContext();
  return useQuery({ queryKey: dbKeys.seen, queryFn: () => listSeenKeys(db) });
}

export function useTitleStatus(mediaType: MediaType, id: number) {
  const db = useSQLiteContext();
  return useQuery({ queryKey: dbKeys.status(mediaType, id), queryFn: () => getStatus(db, mediaType, id) });
}

export function useApplyAction() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ title, action }: { title: Title; action: SwipeAction }) => applyAction(db, title, action),
    onSettled: () => qc.invalidateQueries({ queryKey: dbKeys.all }),
  });
}

export function useRemoveFrom() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ list, title }: { list: 'watched' | 'watchlist'; title: Pick<Title, 'id' | 'mediaType'> }) =>
      removeFrom(db, list, title),
    onSettled: () => qc.invalidateQueries({ queryKey: dbKeys.all }),
  });
}
