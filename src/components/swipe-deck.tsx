import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SwipeCard, type SwipeCardHandle } from '@/components/swipe-card';
import { Colors, Spacing } from '@/constants/theme';
import { titleKey, type SwipeAction, type Title } from '@/types/media';

type Props = {
  cards: Title[];
  onSwiped: (title: Title, action: SwipeAction) => void;
  onOpen: (title: Title) => void;
};

/** Renders the top two cards (the second peeks behind) plus tap-friendly action buttons. */
export function SwipeDeck({ cards, onSwiped, onOpen }: Props) {
  const topRef = useRef<SwipeCardHandle>(null);
  const visible = cards.slice(0, 2);

  const handleSwiped = (title: Title, action: SwipeAction) => {
    Haptics.impactAsync(
      action === 'skip' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
    ).catch(() => {});
    onSwiped(title, action);
  };

  return (
    <View style={styles.root}>
      <View style={styles.stack}>
        {visible
          .map((t, i) => (
            <View key={titleKey(t)} style={[StyleSheet.absoluteFill, i > 0 && styles.behind]} pointerEvents={i === 0 ? 'auto' : 'none'}>
              <SwipeCard
                ref={i === 0 ? topRef : undefined}
                title={t}
                active={i === 0}
                onSwiped={handleSwiped}
                onPress={onOpen}
              />
            </View>
          ))
          .reverse()}
      </View>

      <View style={styles.actions}>
        <ActionButton label="Skip" color={Colors.skip} onPress={() => topRef.current?.swipe('skip')} />
        <ActionButton label="Watchlist" color={Colors.watchlist} onPress={() => topRef.current?.swipe('watchlist')} />
        <ActionButton label="Watched" color={Colors.watched} onPress={() => topRef.current?.swipe('watched')} />
      </View>
    </View>
  );
}

function ActionButton({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, { borderColor: color, opacity: pressed ? 0.6 : 1 }]}>
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stack: { flex: 1, marginHorizontal: Spacing.three },
  behind: { transform: [{ scale: 0.95 }, { translateY: 14 }], opacity: 0.9 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  button: {
    flex: 1,
    marginHorizontal: Spacing.one,
    paddingVertical: Spacing.two + 4,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
  },
  buttonText: { fontWeight: '700', fontSize: 15 },
});
