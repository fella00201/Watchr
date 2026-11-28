import { FlatList } from 'react-native';

import { EmptyState, Loading, Screen, SmallButton, TitleRow, TokenGate } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useApplyAction } from '@/db/hooks';
import { useRecommendations } from '@/hooks/use-recommendations';

export default function ForYouScreen() {
  return (
    <Screen title="For You">
      <TokenGate>
        <Recommendations />
      </TokenGate>
    </Screen>
  );
}

function Recommendations() {
  const { data, hasSeeds, isLoading, error } = useRecommendations();
  const apply = useApplyAction();

  if (!hasSeeds && !isLoading) {
    return (
      <EmptyState
        title="Log a few titles first"
        body="Recommendations are based on what you've watched. Swipe right on some cards in Discover."
      />
    );
  }
  if (isLoading && data.length === 0) return <Loading />;
  if (error && data.length === 0) return <EmptyState title="Couldn't load recommendations" body={error.message} />;

  return (
    <FlatList
      data={data}
      keyExtractor={(t) => `${t.mediaType}:${t.id}`}
      contentContainerStyle={{ flexGrow: 1 }}
      ListEmptyComponent={<EmptyState title="No new recommendations" body="Log more titles to get fresh picks." />}
      renderItem={({ item }) => (
        <TitleRow
          title={item}
          subtitle={`Because you watched ${item.because.slice(0, 2).join(', ')}`}
          right={
            <SmallButton
              label="+ List"
              color={Colors.watchlist}
              onPress={() => apply.mutate({ title: item, action: 'watchlist' })}
            />
          }
        />
      )}
    />
  );
}
