import type { useRouter } from 'expo-router';

type AppRouter = ReturnType<typeof useRouter>;

// Après une connexion réussie : retour à l'écran précédent (ex. la page du logement), sinon accueil.
export function finishAuth(router: AppRouter): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}
