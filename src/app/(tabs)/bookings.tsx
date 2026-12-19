import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { cancelBooking, getBookings, getHostBookings, getProperty, idFromIri } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { apiDateKey, formatApiDate, toISODate, startOfToday } from '@/dates';
import { colors, radius } from '@/theme';
import type { Booking, Property } from '@/types';

type Mode = 'guest' | 'host';

export default function BookingsScreen() {
  const router = useRouter();
  const { token, isHost, handleError } = useAuth();

  const [mode, setMode] = useState<Mode>('guest');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [properties, setProperties] = useState<Record<string, Property>>({});
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (currentMode: Mode) => {
      if (!token) return;

      try {
        setError(null);

        const list = currentMode === 'host' ? await getHostBookings(token) : await getBookings(token);
        list.sort((a, b) => apiDateKey(b.startDate).localeCompare(apiDateKey(a.startDate)));

        // Une réservation ne contient que l'adresse de l'annonce : on va chercher chaque annonce une seule fois.
        const iris = [...new Set(list.map((b) => b.property))];
        const loaded = await Promise.all(
          iris.map(async (iri) => [iri, await getProperty(idFromIri(iri)).catch(() => null)] as const),
        );

        const byIri: Record<string, Property> = {};
        for (const [iri, property] of loaded) {
          if (property) byIri[iri] = property;
        }

        setProperties(byIri);
        setBookings(list);
      } catch (e) {
        setError(handleError(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, handleError],
  );

  // Recharge à chaque fois que l'onglet est affiché (ex. juste après une réservation)
  useFocusEffect(
    useCallback(() => {
      if (token) {
        setLoading(true);
        void load(mode);
      }
    }, [token, mode, load]),
  );

  function confirmCancel(booking: Booking) {
    Alert.alert('Annuler cette réservation ?', 'Cette action est définitive.', [
      { text: 'Garder', style: 'cancel' },
      {
        text: 'Annuler la réservation',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelBooking(token!, booking.id);
            setBookings((current) => current.filter((b) => b.id !== booking.id));
          } catch (e) {
            setError(handleError(e));
          }
        },
      },
    ]);
  }

  if (!token) {
    return (
      <Screen>
        <Text style={styles.title}>Tes réservations</Text>
        <Text style={styles.muted}>Connecte-toi pour retrouver tes réservations.</Text>
        <Button title="Se connecter" onPress={() => router.push('/login')} />
      </Screen>
    );
  }

  const today = toISODate(startOfToday());

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void load(mode);
      }}
    >
      {isHost && (
        <View style={styles.switch}>
          {(['guest', 'host'] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={[styles.switchItem, mode === m && styles.switchActive]}>
              <Text style={[styles.switchText, mode === m && styles.switchTextActive]}>
                {m === 'guest' ? 'Mes voyages' : 'Reçues'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {error && <Message text={error} />}

      {loading && bookings.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : bookings.length === 0 ? (
        <Text style={styles.muted}>
          {mode === 'host' ? 'Aucune réservation reçue pour le moment.' : 'Tu n’as pas encore de réservation.'}
        </Text>
      ) : (
        bookings.map((booking) => {
          const property = properties[booking.property];
          const past = apiDateKey(booking.endDate) < today;

          return (
            <View key={booking.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {property?.title ?? `Annonce n°${idFromIri(booking.property)}`}
                </Text>
                <Text style={[styles.badge, past && styles.badgePast]}>{past ? 'Passée' : 'À venir'}</Text>
              </View>

              {property && <Text style={styles.muted}>{property.city}</Text>}
              <Text style={styles.dates}>
                Du {formatApiDate(booking.startDate)} au {formatApiDate(booking.endDate)}
              </Text>
              <Text style={styles.total}>{booking.totalPrice} MAD</Text>

              {mode === 'guest' && !past && (
                <Button title="Annuler" variant="secondary" onPress={() => confirmCancel(booking)} />
              )}
            </View>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  muted: { fontSize: 15, color: colors.muted },
  switch: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius, padding: 4 },
  switchItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: radius - 4 },
  switchActive: { backgroundColor: colors.white },
  switchText: { fontWeight: '600', color: colors.muted },
  switchTextActive: { color: colors.text },
  card: { gap: 6, padding: 16, borderRadius: radius, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
    backgroundColor: colors.successBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  badgePast: { color: colors.muted, backgroundColor: colors.surface },
  dates: { fontSize: 15, color: colors.text },
  total: { fontSize: 16, fontWeight: '800', color: colors.text },
});
