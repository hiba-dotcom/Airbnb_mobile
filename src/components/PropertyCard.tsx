import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { UPLOADS_URL } from '@/config';
import { colors, radius } from '@/theme';
import type { Property } from '@/types';

export function PropertyCard({ property, onPress }: { property: Property; onPress: () => void }) {
  const cover = property.images[0];

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {cover ? (
        <Image source={{ uri: `${UPLOADS_URL}/${cover}` }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Text style={styles.placeholderIcon}>🏠</Text>
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {property.title}
        </Text>
        <Text style={styles.city}>{property.city}</Text>
        <Text style={styles.meta}>Jusqu’à {property.maxGuests} voyageurs</Text>
        <Text style={styles.price}>
          {property.pricePerNight} MAD <Text style={styles.perNight}>/ nuit</Text>
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  pressed: { opacity: 0.85 },
  image: { width: '100%', height: 180, backgroundColor: colors.surface },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderIcon: { fontSize: 40 },
  body: { padding: 14, gap: 2 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  city: { fontSize: 14, color: colors.muted },
  meta: { fontSize: 13, color: colors.muted },
  price: { marginTop: 6, fontSize: 16, fontWeight: '700', color: colors.text },
  perNight: { fontWeight: '400', color: colors.muted },
});
