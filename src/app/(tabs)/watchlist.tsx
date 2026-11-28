import { FlatList } from 'react-native';

import { EmptyState, Loading, Screen, SmallButton, TitleRow } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useApplyAction, useRemoveFrom, useWatchlist } from '@/db/hooks';

export default function WatchlistScreen() {
  const { data, isPending } = useWatchlist();
  const apply = useApplyAction();
  const remove = useRemoveFrom();

  return (
    <Screen title="Watchlist">
      {isPending ? (
        <Loading />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(t) => `${t.mediaType}:${t.id}`}
          contentContainerStyle={{ flexGrow: 1 }}
          ListEmptyComponent={
            <EmptyState title="Nothing saved yet" body="Swipe up on a card in Discover to save it for later." />
          }
          renderItem={({ item }) => (
            <TitleRow
              title={item}
              right={
                <>
                  <SmallButton
                    label="Watched"
                    color={Colors.watched}
                    onPress={() => apply.mutate({ title: item, action: 'watched' })}
                  />
                  <SmallButton label="Remove" onPress={() => remove.mutate({ list: 'watchlist', title: item })} />
                </>
              }
            />
          )}
        />
      )}
    </Screen>
  );
}
