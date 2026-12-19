import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { ApiError, getMe } from '@/api';
import type { Me } from '@/types';

// Le token est gardé dans le stockage chiffré du téléphone (Keychain sur iOS, Keystore sur Android).
const TOKEN_KEY = 'auth_token';

interface AuthContextValue {
  ready: boolean; // le token enregistré a fini d'être lu
  token: string | null;
  me: Me | null;
  isHost: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
  // Transforme une erreur en message. Si le token a expiré (401), déconnecte l'utilisateur.
  handleError: (error: unknown) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  // Au lancement : récupérer le token déjà enregistré
  useEffect(() => {
    SecureStore.getItemAsync(TOKEN_KEY)
      .then(setToken)
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (newToken: string) => {
    await SecureStore.setItemAsync(TOKEN_KEY, newToken);
    setToken(newToken);
  }, []);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
    setMe(null);
  }, []);

  // Charger le profil dès que le token change
  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    getMe(token)
      .then((profile) => {
        if (!cancelled) setMe(profile);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) {
          void signOut(); // token expiré ou invalide
        } else {
          setMe(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, signOut]);

  const refreshMe = useCallback(async () => {
    if (token) setMe(await getMe(token));
  }, [token]);

  const handleError = useCallback(
    (error: unknown): string => {
      if (error instanceof ApiError && error.status === 401) {
        void signOut();

        return 'Ta session a expiré, reconnecte-toi.';
      }

      return error instanceof Error ? error.message : 'Une erreur est survenue.';
    },
    [signOut],
  );

  // Sans token, il n'y a pas de profil (même si l'ancien est encore en mémoire une fraction de seconde)
  const currentMe = token ? me : null;

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      token,
      me: currentMe,
      isHost: !!currentMe?.roles.includes('ROLE_HOST'),
      signIn,
      signOut,
      refreshMe,
      handleError,
    }),
    [ready, token, currentMe, signIn, signOut, refreshMe, handleError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth doit être utilisé à l’intérieur de <AuthProvider>.');
  }

  return ctx;
}
