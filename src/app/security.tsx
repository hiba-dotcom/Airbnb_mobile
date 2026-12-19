import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { disableTwoFactor, enableTwoFactor, setupTwoFactor } from '@/api';
import { useAuth } from '@/AuthContext';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Message } from '@/components/Message';
import { Screen } from '@/components/Screen';
import { colors, radius } from '@/theme';

export default function SecurityScreen() {
  const { token, me, refreshMe, handleError } = useAuth();

  const [setup, setSetup] = useState<{ otpauthUri: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return <Redirect href="/login" />;
  }

  if (!me) {
    return (
      <Screen>
        <ActivityIndicator size="large" color={colors.primary} />
      </Screen>
    );
  }

  async function run(action: () => Promise<void>) {
    setError(null);
    setBusy(true);

    try {
      await action();
    } catch (e) {
      setError(handleError(e));
    } finally {
      setBusy(false);
    }
  }

  // Étape 3 : les codes de secours, affichés une seule fois
  if (backupCodes) {
    return (
      <Screen>
        <Text style={styles.title}>Double authentification activée</Text>
        <Message
          kind="success"
          text="Garde ces codes de secours dans un endroit sûr. Chacun ne fonctionne qu’une fois et ils ne seront plus affichés."
        />

        <View style={styles.codes}>
          {backupCodes.map((c) => (
            <Text key={c} selectable style={styles.code}>
              {c}
            </Text>
          ))}
        </View>

        <Button
          title="Copier / partager les codes"
          variant="secondary"
          onPress={() => void Share.share({ message: backupCodes.join('\n') })}
        />
        <Button
          title="J’ai noté mes codes"
          onPress={() => {
            setBackupCodes(null);
            void refreshMe();
          }}
        />
      </Screen>
    );
  }

  // 2FA déjà active : possibilité de la désactiver
  if (me.twoFactorEnabled) {
    return (
      <Screen>
        <Text style={styles.title}>Double authentification</Text>
        <Message kind="success" text="Elle est activée sur ton compte." />
        <Text style={styles.text}>
          Pour la désactiver, confirme ton mot de passe et saisis un code de ton application (ou un code de secours).
        </Text>

        <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry />
        <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" autoCapitalize="none" />

        {error && <Message text={error} />}

        <Button
          title="Désactiver"
          variant="danger"
          loading={busy}
          disabled={!password || !code}
          onPress={() =>
            void run(async () => {
              await disableTwoFactor(token, password, code);
              setPassword('');
              setCode('');
              await refreshMe();
            })
          }
        />
      </Screen>
    );
  }

  // Étape 2 : scanner le QR code puis confirmer avec un premier code
  if (setup) {
    return (
      <Screen>
        <Text style={styles.title}>Scanne ce QR code</Text>
        <Text style={styles.text}>
          Ouvre Google Authenticator, Authy ou une application équivalente, puis ajoute un compte en scannant ce code.
        </Text>

        <View style={styles.qr}>
          <QRCode value={setup.otpauthUri} size={200} />
        </View>

        <Text style={styles.text}>Impossible de scanner ? Saisis cette clé à la main :</Text>
        <Text selectable style={styles.secret}>
          {setup.secret}
        </Text>

        <Field
          label="Code à 6 chiffres affiché dans l’application"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          placeholder="123456"
        />

        {error && <Message text={error} />}

        <Button
          title="Activer"
          loading={busy}
          disabled={code.length < 6}
          onPress={() =>
            void run(async () => {
              const codes = await enableTwoFactor(token, code);
              setCode('');
              setSetup(null);
              setBackupCodes(codes);
            })
          }
        />
      </Screen>
    );
  }

  // Étape 1 : introduction
  return (
    <Screen>
      <Text style={styles.title}>Double authentification</Text>
      <Text style={styles.text}>
        En plus de ton mot de passe, il faudra un code à 6 chiffres généré par ton téléphone à chaque connexion. Même si
        ton mot de passe est volé, personne ne pourra se connecter à ta place.
      </Text>

      {error && <Message text={error} />}

      <Button
        title="Commencer"
        loading={busy}
        onPress={() =>
          void run(async () => {
            setSetup(await setupTwoFactor(token));
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  text: { fontSize: 15, lineHeight: 22, color: colors.muted },
  qr: { alignItems: 'center', padding: 16, borderRadius: radius, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  secret: { fontSize: 16, fontWeight: '700', letterSpacing: 1, color: colors.text, textAlign: 'center' },
  codes: { gap: 8, padding: 16, borderRadius: radius, backgroundColor: colors.surface },
  code: { fontSize: 18, fontWeight: '700', letterSpacing: 2, color: colors.text, textAlign: 'center' },
});
