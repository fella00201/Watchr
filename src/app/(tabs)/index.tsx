import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SwipeDeck } from '@/components/swipe-deck';
import { Chips, EmptyState, Loading, Screen, SmallButton, TokenGate, openTitle } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useApplyAction } from '@/db/hooks';
import { useDeck } from '@/hooks/use-deck';
import { useFilters, type DeckFilter } from '@/store/filters';
import { titleKey, type SwipeAction, type Title } from '@/types/media';

const FILTERS: { value: DeckFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'series', label: 'Series' },
  { value: 'anime', label: 'Anime' },
];

export default function DiscoverScreen() {
  const { deck: filter, setDeck } = useFilters();

  return (
    <Screen title="Discover">
      <Chips options={FILTERS} value={filter} onChange={setDeck} />
      <TokenGate>
        <Deck filter={filter} />
      </TokenGate>
    </Screen>
  );
}

function Deck({ filter }: { filter: DeckFilter }) {
  // Swipes hide the card immediately, before the DB write lands and `seen` refetches.
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const { cards, isLoading, error, refetch, exhausted } = useDeck(filter, dismissed);
  const apply = useApplyAction();

  const onSwiped = (title: Title, action: SwipeAction) => {
    setDismissed((prev) => new Set(prev).add(titleKey(title)));
    apply.mutate({ title, action });
  };

  if (error) {
    return (
      <EmptyState
        title="Couldn't load titles"
        body={error.message}
        action={<SmallButton label="Try again" color={Colors.accent} onPress={() => refetch()} />}
      />
    );
  }
  if (isLoading) return <Loading />;
  if (exhausted) return <EmptyState title="You've seen everything here" body="Try another filter." />;
  if (cards.length === 0) return <Loading />;

  return (
    <View style={styles.flex}>
      <SwipeDeck cards={cards} onSwiped={onSwiped} onOpen={openTitle} />
      <Text style={styles.hint}>Right: watched · Up: watchlist · Left: skip · Tap: details</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hint: { color: Colors.textMuted, fontSize: 12, textAlign: 'center', paddingBottom: Spacing.two },
});
