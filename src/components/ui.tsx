import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { hasTmdbToken } from '@/api/tmdb';
import { PosterImage } from '@/components/poster-image';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Title } from '@/types/media';

export function Screen({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.heading}>{title}</Text>
        {right}
      </View>
      {children}
    </SafeAreaView>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {action}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={Colors.accent} />
    </View>
  );
}

export function MissingToken() {
  return (
    <EmptyState
      title="Add your TMDB token"
      body={
        'Copy .env.example to .env, paste your TMDB "API Read Access Token" into EXPO_PUBLIC_TMDB_TOKEN, then restart with `npm start -- --clear`.'
      }
    />
  );
}

export function TokenGate({ children }: { children: ReactNode }) {
  return hasTmdbToken ? <>{children}</> : <MissingToken />;
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.chip, selected && styles.chipSelected]}>
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const KIND_LABEL = { movie: 'Movie', series: 'Series', anime: 'Anime' } as const;

export function openTitle(t: Pick<Title, 'id' | 'mediaType'>) {
  router.push({ pathname: '/title/[type]/[id]', params: { type: t.mediaType, id: String(t.id) } });
}

export function TitleRow({ title, subtitle, right }: { title: Title; subtitle?: string; right?: ReactNode }) {
  return (
    <Pressable onPress={() => openTitle(title)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <PosterImage path={title.posterPath} title={title.title} size="w342" style={styles.rowPoster} />
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {title.title}
        </Text>
        <Text style={styles.rowMeta}>{[KIND_LABEL[title.kind], title.year].filter(Boolean).join(' · ')}</Text>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function SmallButton({ label, onPress, color = Colors.textSecondary }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.small, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={[styles.smallText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  heading: { color: Colors.text, fontSize: 30, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  emptyTitle: { color: Colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyBody: { color: Colors.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 21 },
  chips: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, gap: Spacing.two },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  chipSelected: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { color: Colors.textSecondary, fontWeight: '600' },
  chipTextSelected: { color: Colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  rowPoster: { width: 56, height: 84, borderRadius: Radius.sm },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  rowMeta: { color: Colors.textSecondary, fontSize: 13 },
  rowSubtitle: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  small: { paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  smallText: { fontSize: 13, fontWeight: '600' },
});
