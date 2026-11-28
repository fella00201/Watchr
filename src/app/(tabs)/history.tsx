import { useMemo, useState } from 'react';
import { FlatList } from 'react-native';

import { Chips, EmptyState, Loading, Screen, SmallButton, TitleRow } from '@/components/ui';
import { useRemoveFrom, useWatched } from '@/db/hooks';
import type { DeckFilter } from '@/store/filters';

const FILTERS: { value: DeckFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'series', label: 'Series' },
  { value: 'anime', label: 'Anime' },
];

const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export default function HistoryScreen() {
  const { data, isPending } = useWatched();
  const remove = useRemoveFrom();
  const [filter, setFilter] = useState<DeckFilter>('all');

  const items = useMemo(
    () => (data ?? []).filter((t) => filter === 'all' || t.kind === filter),
    [data, filter],
  );

  return (
    <Screen title="Watched">
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {isPending ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(t) => `${t.mediaType}:${t.id}`}
          contentContainerStyle={{ flexGrow: 1 }}
          ListEmptyComponent={
            <EmptyState title="Nothing logged yet" body="Swipe right on a card in Discover to log it as watched." />
          }
          renderItem={({ item }) => (
            <TitleRow
              title={item}
              subtitle={`Watched ${dateFmt.format(item.watchedAt)}`}
              right={<SmallButton label="Undo" onPress={() => remove.mutate({ list: 'watched', title: item })} />}
            />
          )}
        />
      )}
    </Screen>
  );
}
