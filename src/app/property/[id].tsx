import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { createBooking, getProperty } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { UPLOADS_URL } from '@/config';
import { addDays, countNights, startOfToday, toISODate } from '@/dates';
import { colors, radius } from '@/theme';
import type { Property } from '@/types';

export default function PropertyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { token, me, handleError } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const tomorrow = useMemo(() => addDays(startOfToday(), 1), []);
  const [startDate, setStartDate] = useState<Date>(tomorrow);
  const [endDate, setEndDate] = useState<Date>(addDays(tomorrow, 2));
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getProperty(Number(id))
      .then((data) => {
        if (!cancelled) setProperty(data);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : 'Logement introuvable.');
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loadError) {
    return (
      <Screen>
        <Message text={loadError} />
      </Screen>
    );
  }

  if (!property) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const nights = countNights(startDate, endDate);
  const total = nights * property.pricePerNight;
  const isOwner = !!me && property.owner === `/api/users/${me.id}`;
  const imageWidth = width - 40;

  function changeStart(date: Date) {
    setStartDate(date);
    // le départ doit toujours être après l'arrivée
    if (countNights(date, endDate) < 1) setEndDate(addDays(date, 1));
  }

  async function handleBooking() {
    if (!token) {
      router.push('/login');

      return;
    }
    if (nights < 1) {
      setBookingError('La date de départ doit être après la date d’arrivée.');

      return;
    }

    setBookingError(null);
    setSubmitting(true);

    try {
      const booking = await createBooking(token, {
        propertyId: property!.id,
        startDate: toISODate(startDate),
        endDate: toISODate(endDate),
      });

      Alert.alert('Réservation confirmée', `Total : ${booking.totalPrice} MAD pour ${nights} ${nights > 1 ? 'nuits' : 'nuit'}.`, [
        { text: 'Voir mes réservations', onPress: () => router.replace('/bookings') },
      ]);
    } catch (e) {
      setBookingError(handleError(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      {property.images.length > 0 && (
        <FlatList
          data={property.images}
          keyExtractor={(name) => name}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={imageWidth + 12}
          decelerationRate="fast"
          ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
          renderItem={({ item }) => (
            <Image source={{ uri: `${UPLOADS_URL}/${item}` }} style={[styles.photo, { width: imageWidth }]} />
          )}
        />
      )}

      <View style={styles.header}>
        <Text style={styles.title}>{property.title}</Text>
        <Text style={styles.city}>{property.city}</Text>
        <Text style={styles.meta}>Jusqu’à {property.maxGuests} voyageurs</Text>
      </View>

      <Text style={styles.description}>{property.description}</Text>

      <View style={styles.booking}>
        <Text style={styles.price}>
          {property.pricePerNight} MAD <Text style={styles.perNight}>par nuit</Text>
        </Text>

        {isOwner ? (
          <Message text="C’est ton annonce : tu ne peux pas la réserver." />
        ) : (
          <>
            <DateField label="Arrivée" value={startDate} minimumDate={tomorrow} onChange={changeStart} />
            <DateField label="Départ" value={endDate} minimumDate={addDays(startDate, 1)} onChange={setEndDate} />

            {nights >= 1 && (
              <Text style={styles.total}>
                {nights} {nights > 1 ? 'nuits' : 'nuit'} × {property.pricePerNight} MAD ={' '}
                <Text style={styles.totalAmount}>{total} MAD</Text>
              </Text>
            )}

            {bookingError && <Message text={bookingError} />}

            <Button
              title={token ? 'Réserver' : 'Se connecter pour réserver'}
              onPress={() => void handleBooking()}
              loading={submitting}
            />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  photo: { height: 240, borderRadius: radius, backgroundColor: colors.surface },
  header: { gap: 2 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  city: { fontSize: 16, color: colors.muted },
  meta: { fontSize: 14, color: colors.muted },
  description: { fontSize: 16, lineHeight: 24, color: colors.text },
  booking: { gap: 12, padding: 16, borderRadius: radius, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  price: { fontSize: 20, fontWeight: '800', color: colors.text },
  perNight: { fontSize: 14, fontWeight: '400', color: colors.muted },
  total: { fontSize: 15, color: colors.text },
  totalAmount: { fontWeight: '800' },
});
