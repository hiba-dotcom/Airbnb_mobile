import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { login } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { finishAuth } from '@/navigation';
import { colors } from '@/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLogin() {
    setError(null);
    setBusy(true);

    try {
      const result = await login(email.trim(), password);

      if ('challenge' in result) {
        // 2FA activée : on remplace cet écran par celui du code (pas d'écran en trop dans l'historique)
        router.replace({ pathname: '/verify-2fa', params: { challenge: result.challenge } });
      } else {
        await signIn(result.token);
        finishAuth(router);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.title}>Content de te revoir</Text>

      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="nom@exemple.com"
      />
      <Field
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        placeholder="Ton mot de passe"
      />

      {error && <Message text={error} />}

      <Button title="Se connecter" onPress={() => void handleLogin()} loading={busy} disabled={!email || !password} />
      <Button title="Pas encore de compte ? Créer un compte" variant="link" onPress={() => router.replace('/register')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
});
