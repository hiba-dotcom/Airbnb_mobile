// Adresse de ton serveur Symfony, définie dans le fichier .env à la racine du projet mobile :
//   EXPO_PUBLIC_API_URL=http://192.168.1.10:8000
// (l'IP de ton ordinateur sur le Wi-Fi, jamais "localhost" : sur le téléphone, localhost = le téléphone lui-même)
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.0.104:8000').replace(/\/$/, '');

export const API_URL = `${API_BASE_URL}/api`;
export const UPLOADS_URL = `${API_BASE_URL}/uploads/properties`;
