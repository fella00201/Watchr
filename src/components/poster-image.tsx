import { Image, type ImageStyle } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp } from 'react-native';

import { imageUrl } from '@/api/tmdb';
import { Colors } from '@/constants/theme';

type Props = {
  path: string | null;
  title: string;
  size?: 'w342' | 'w500' | 'w780';
  style?: StyleProp<ImageStyle>;
};

export function PosterImage({ path, title, size = 'w500', style }: Props) {
  const uri = imageUrl(path, size);
  if (!uri) {
    return (
      <View style={[styles.fallback, style]}>
        <Text style={styles.fallbackText} numberOfLines={3}>
          {title}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={style}
      contentFit="cover"
      transition={150}
      cachePolicy="memory-disk"
      accessibilityLabel={`${title} poster`}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: Colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  fallbackText: { color: Colors.textSecondary, textAlign: 'center', fontWeight: '600' },
});
