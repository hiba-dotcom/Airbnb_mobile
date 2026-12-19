import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';

import { getProperties } from '@/api';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { PropertyCard } from '@/components/PropertyCard';
import { colors, radius } from '@/theme';
import type { Property } from '@/types';

export default function ExploreScreen() {
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      setProperties(await getProperties());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Premier chargement au lancement de l'écran
  useEffect(() => {
    let cancelled = false;

    getProperties()
      .then((data) => {
        if (!cancelled) setProperties(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Recherche simple sur la ville ou le titre, faite sur le téléphone
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return properties;

    return properties.filter((p) => p.city.toLowerCase().includes(term) || p.title.toLowerCase().includes(term));
  }, [properties, search]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error && properties.length === 0) {
    return (
      <View style={styles.center}>
        <View style={styles.errorBox}>
          <Message text={error} />
          <Button
            title="Réessayer"
            onPress={() => {
              setLoading(true);
              void load();
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={filtered}
      keyExtractor={(item) => String(item.id)}
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load();
      }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <TextInput
          style={styles.search}
          placeholder="Rechercher une ville ou un titre"
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          returnKeyType="search"
        />
      }
      ListEmptyComponent={<Text style={styles.empty}>Aucun logement trouvé.</Text>}
      renderItem={({ item }) => (
        <PropertyCard
          property={item}
          onPress={() => router.push({ pathname: '/property/[id]', params: { id: String(item.id) } })}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.white },
  content: { padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.white },
  errorBox: { gap: 12, alignSelf: 'stretch' },
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 16,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  separator: { height: 16 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 32 },
});
