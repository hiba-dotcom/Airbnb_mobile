import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { verifyTwoFactor } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { finishAuth } from '@/navigation';
import { colors } from '@/theme';

export default function VerifyTwoFactorScreen() {
  const { challenge } = useLocalSearchParams<{ challenge: string }>();
  const router = useRouter();
  const { signIn } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleVerify() {
    setError(null);
    setBusy(true);

    try {
      const token = await verifyTwoFactor(challenge, code);
      await signIn(token);
      finishAuth(router);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.title}>Vérification en deux étapes</Text>
      <Text style={styles.text}>
        Saisis le code à 6 chiffres affiché par ton application d’authentification, ou l’un de tes codes de secours.
      </Text>

      <Field
        label="Code"
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        autoFocus
        placeholder="123456"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {error && <Message text={error} />}

      <Button title="Valider" onPress={() => void handleVerify()} loading={busy} disabled={!code} />
      <Button title="Retour à la connexion" variant="link" onPress={() => router.replace('/login')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  text: { fontSize: 15, lineHeight: 22, color: colors.muted },
});
