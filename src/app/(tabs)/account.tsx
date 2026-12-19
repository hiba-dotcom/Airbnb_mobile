import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { becomeHost } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { colors, radius } from '@/theme';

export default function AccountScreen() {
  const router = useRouter();
  const { token, me, isHost, signIn, signOut, handleError } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <Screen>
        <Text style={styles.title}>Bienvenue</Text>
        <Text style={styles.muted}>Connecte-toi pour réserver un logement et suivre tes réservations.</Text>
        <Button title="Se connecter" onPress={() => router.push('/login')} />
        <Button title="Créer un compte" variant="secondary" onPress={() => router.push('/register')} />
      </Screen>
    );
  }

  async function handleBecomeHost() {
    setError(null);
    setBusy(true);

    try {
      // Le serveur renvoie un nouveau token qui contient le rôle « hôte »
      await signIn(await becomeHost(token!));
    } catch (e) {
      setError(handleError(e));
    } finally {
      setBusy(false);
    }
  }

  const role = me?.roles.includes('ROLE_ADMIN') ? 'Administrateur' : isHost ? 'Hôte' : 'Voyageur';

  return (
    <Screen>
      <View style={styles.profile}>
        <Text style={styles.name}>{me ? `${me.firstName} ${me.lastName}` : '…'}</Text>
        <Text style={styles.muted}>{me?.email}</Text>
        <Text style={styles.role}>{role}</Text>
      </View>

      {error && <Message text={error} />}

      <Button
        title={me?.twoFactorEnabled ? 'Sécurité : double authentification activée' : 'Activer la double authentification'}
        variant="secondary"
        onPress={() => router.push('/security')}
      />

      {!isHost && me && <Button title="Devenir hôte" variant="secondary" onPress={() => void handleBecomeHost()} loading={busy} />}

      {isHost && (
        <Text style={styles.muted}>Pour publier ou modifier tes annonces, utilise pour l’instant le site web.</Text>
      )}

      <Button title="Se déconnecter" variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  muted: { fontSize: 15, color: colors.muted },
  profile: { gap: 4, padding: 16, borderRadius: radius, backgroundColor: colors.surface },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  role: { marginTop: 4, fontSize: 13, fontWeight: '700', color: colors.primary },
});
