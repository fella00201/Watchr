import { useImperativeHandle, type Ref } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PosterImage } from '@/components/poster-image';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { SwipeAction, Title } from '@/types/media';

export type SwipeCardHandle = { swipe: (action: SwipeAction) => void };

type Props = {
  title: Title;
  /** Only the top card reacts to gestures. */
  active: boolean;
  onSwiped: (title: Title, action: SwipeAction) => void;
  onPress?: (title: Title) => void;
  ref?: Ref<SwipeCardHandle>;
};

const KIND_LABEL = { movie: 'Movie', series: 'Series', anime: 'Anime' } as const;

export function SwipeCard({ title, active, onSwiped, onPress, ref }: Props) {
  const { width, height } = useWindowDimensions();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  const thresholdX = width * 0.28;
  const thresholdY = height * 0.18;

  const finish = (action: SwipeAction) => onSwiped(title, action);

  const flyOut = (action: SwipeAction) => {
    'worklet';
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(finish, action);
    };
    if (action === 'watchlist') {
      ty.set(withTiming(-height * 1.2, { duration: 260 }, done));
    } else {
      const dir = action === 'watched' ? 1 : -1;
      tx.set(withTiming(dir * width * 1.5, { duration: 260 }, done));
      ty.set(withTiming(ty.get() + 40, { duration: 260 }));
    }
  };

  useImperativeHandle(ref, () => ({ swipe: (action) => flyOut(action) }));

  const pan = usePanGesture({
    enabled: active,
    onUpdate: (e) => {
      'worklet';
      tx.set(e.translationX);
      ty.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      const goesUp = e.translationY < -thresholdY || e.velocityY < -1200;
      const goesSide = Math.abs(e.translationX) > thresholdX || Math.abs(e.velocityX) > 1000;
      if (goesUp && Math.abs(e.translationY) > Math.abs(e.translationX)) {
        flyOut('watchlist');
      } else if (goesSide) {
        flyOut(e.translationX > 0 ? 'watched' : 'skip');
      } else {
        tx.set(withSpring(0));
        ty.set(withSpring(0));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.get() },
      { translateY: ty.get() },
      { rotate: `${interpolate(tx.get(), [-width, width], [-14, 14], Extrapolation.CLAMP)}deg` },
    ],
  }));
  const watchedStamp = useAnimatedStyle(() => ({
    opacity: interpolate(tx.get(), [0, thresholdX], [0, 1], Extrapolation.CLAMP),
  }));
  const skipStamp = useAnimatedStyle(() => ({
    opacity: interpolate(tx.get(), [-thresholdX, 0], [1, 0], Extrapolation.CLAMP),
  }));
  const watchlistStamp = useAnimatedStyle(() => ({
    opacity: interpolate(ty.get(), [-thresholdY, 0], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.card, cardStyle]}
        onTouchEnd={() => {
          // Treat a near-stationary touch as a tap to open details.
          if (active && onPress && Math.abs(tx.get()) < 4 && Math.abs(ty.get()) < 4) onPress(title);
        }}>
        <PosterImage path={title.posterPath} title={title.title} size="w780" style={StyleSheet.absoluteFill} />

        <Animated.View style={[styles.stamp, styles.stampLeft, { borderColor: Colors.watched }, watchedStamp]}>
          <Text style={[styles.stampText, { color: Colors.watched }]}>WATCHED</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampRight, { borderColor: Colors.skip }, skipStamp]}>
          <Text style={[styles.stampText, { color: Colors.skip }]}>SKIP</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampBottom, { borderColor: Colors.watchlist }, watchlistStamp]}>
          <Text style={[styles.stampText, { color: Colors.watchlist }]}>WATCHLIST</Text>
        </Animated.View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {title.title}
          </Text>
          <Text style={styles.meta}>
            {[KIND_LABEL[title.kind], title.year, title.voteAverage ? `★ ${title.voteAverage.toFixed(1)}` : null]
              .filter(Boolean)
              .join('  ·  ')}
          </Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  info: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: Spacing.three,
    paddingTop: Spacing.five,
    backgroundColor: 'rgba(11, 11, 16, 0.78)',
  },
  title: { color: Colors.text, fontSize: 24, fontWeight: '800' },
  meta: { color: Colors.textSecondary, marginTop: Spacing.one, fontSize: 14 },
  stamp: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  stampLeft: { top: Spacing.five, left: Spacing.four, transform: [{ rotate: '-14deg' }] },
  stampRight: { top: Spacing.five, right: Spacing.four, transform: [{ rotate: '14deg' }] },
  stampBottom: { bottom: 140, alignSelf: 'center' },
  stampText: { fontSize: 28, fontWeight: '900', letterSpacing: 2 },
});
