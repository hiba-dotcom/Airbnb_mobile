import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { login, register } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { finishAuth } from '@/navigation';
import { colors, radius } from '@/theme';

type AccountType = 'traveler' | 'host';

const OPTIONS: { value: AccountType; title: string; text: string }[] = [
  { value: 'traveler', title: 'Voyageur', text: 'Je cherche un logement' },
  { value: 'host', title: 'Hôte', text: 'Je propose un logement' },
];

export default function RegisterScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('traveler');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canSubmit = firstName && lastName && email && password.length >= 8;

  async function handleRegister() {
    setError(null);
    setBusy(true);

    try {
      await register({
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        plainPassword: password,
        accountType,
      });

      // Compte créé : connexion automatique
      const result = await login(email.trim(), password);

      if ('token' in result) {
        await signIn(result.token);
        finishAuth(router);
      } else {
        router.replace('/login');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.title}>Créer un compte</Text>

      <Field label="Prénom" value={firstName} onChangeText={setFirstName} autoComplete="given-name" />
      <Field label="Nom" value={lastName} onChangeText={setLastName} autoComplete="family-name" />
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
        autoComplete="new-password"
        placeholder="8 caractères minimum"
      />

      <View style={styles.types}>
        <Text style={styles.typesLabel}>Type de compte</Text>
        <View style={styles.typesRow}>
          {OPTIONS.map((option) => {
            const selected = accountType === option.value;

            return (
              <Pressable
                key={option.value}
                onPress={() => setAccountType(option.value)}
                style={[styles.type, selected && styles.typeSelected]}
              >
                <Text style={styles.typeTitle}>{option.title}</Text>
                <Text style={styles.typeText}>{option.text}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {error && <Message text={error} />}

      <Button title="Créer mon compte" onPress={() => void handleRegister()} loading={busy} disabled={!canSubmit} />
      <Button title="Déjà un compte ? Se connecter" variant="link" onPress={() => router.replace('/login')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  types: { gap: 6 },
  typesLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  typesRow: { flexDirection: 'row', gap: 12 },
  type: { flex: 1, padding: 12, borderRadius: radius, borderWidth: 1, borderColor: colors.border },
  typeSelected: { borderColor: colors.primary, backgroundColor: '#FFF1F2' },
  typeTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  typeText: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
