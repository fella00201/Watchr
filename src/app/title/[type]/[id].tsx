import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { tmdb } from '@/api/tmdb';
import { PosterImage } from '@/components/poster-image';
import { EmptyState, Loading, TokenGate } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useApplyAction, useRemoveFrom, useTitleStatus } from '@/db/hooks';
import type { MediaType } from '@/types/media';

export default function TitleScreen() {
  return (
    <TokenGate>
      <TitleDetails />
    </TokenGate>
  );
}

function TitleDetails() {
  const params = useLocalSearchParams<{ type: string; id: string }>();
  const mediaType: MediaType = params.type === 'tv' ? 'tv' : 'movie';
  const id = Number(params.id);

  const details = useQuery({
    queryKey: ['tmdb', 'details', mediaType, id],
    queryFn: () => tmdb.details(mediaType, id),
    enabled: Number.isFinite(id),
    staleTime: 1000 * 60 * 60 * 24,
  });
  const status = useTitleStatus(mediaType, id);
  const apply = useApplyAction();
  const remove = useRemoveFrom();

  if (details.isPending) return <Loading />;
  if (details.error) return <EmptyState title="Couldn't load this title" body={details.error.message} />;

  const t = details.data;
  const watched = status.data?.watched ?? false;
  const onList = status.data?.watchlist ?? false;
  const facts = [
    t.year,
    t.kind === 'movie' ? (t.runtime ? `${t.runtime} min` : null) : t.seasons ? `${t.seasons} seasons` : null,
    t.voteAverage ? `★ ${t.voteAverage.toFixed(1)}` : null,
  ].filter(Boolean);

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: Spacing.six }}>
      <PosterImage path={t.backdropPath ?? t.posterPath} title={t.title} size="w780" style={styles.backdrop} />
      <View style={styles.body}>
        <Text style={styles.title}>{t.title}</Text>
        {t.tagline ? <Text style={styles.tagline}>{t.tagline}</Text> : null}
        <Text style={styles.meta}>{facts.join('  ·  ')}</Text>
        {t.genres.length ? <Text style={styles.genres}>{t.genres.join(', ')}</Text> : null}

        <View style={styles.actions}>
          <Toggle
            label={watched ? '✓ Watched' : 'Mark watched'}
            active={watched}
            color={Colors.watched}
            onPress={() =>
              watched ? remove.mutate({ list: 'watched', title: t }) : apply.mutate({ title: t, action: 'watched' })
            }
          />
          <Toggle
            label={onList ? '✓ On watchlist' : 'Add to watchlist'}
            active={onList}
            color={Colors.watchlist}
            onPress={() =>
              onList ? remove.mutate({ list: 'watchlist', title: t }) : apply.mutate({ title: t, action: 'watchlist' })
            }
          />
        </View>

        {t.overview ? <Text style={styles.overview}>{t.overview}</Text> : null}
      </View>
    </ScrollView>
  );
}

function Toggle({ label, active, color, onPress }: { label: string; active: boolean; color: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.toggle,
        { borderColor: color, backgroundColor: active ? color : 'transparent', opacity: pressed ? 0.7 : 1 },
      ]}>
      <Text style={[styles.toggleText, { color: active ? Colors.background : color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  backdrop: { width: '100%', aspectRatio: 16 / 9 },
  body: { padding: Spacing.three, gap: Spacing.two },
  title: { color: Colors.text, fontSize: 28, fontWeight: '800' },
  tagline: { color: Colors.textSecondary, fontStyle: 'italic' },
  meta: { color: Colors.textSecondary, fontSize: 14 },
  genres: { color: Colors.textMuted, fontSize: 13 },
  actions: { flexDirection: 'row', gap: Spacing.two, marginVertical: Spacing.two },
  toggle: { flex: 1, borderWidth: 2, borderRadius: Radius.md, paddingVertical: Spacing.two + 4, alignItems: 'center' },
  toggleText: { fontWeight: '700' },
  overview: { color: Colors.text, fontSize: 15, lineHeight: 22 },
});
