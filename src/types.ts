export interface Property {
  id: number;
  title: string;
  description: string;
  city: string;
  pricePerNight: number;
  maxGuests: number;
  owner: string; // IRI, ex. "/api/users/3"
  images: string[];
}

export interface Booking {
  id: number;
  property: string; // IRI, ex. "/api/properties/5"
  guest: string;
  startDate: string; // ex. "2026-12-20T00:00:00+00:00"
  endDate: string;
  totalPrice: number;
}

export interface Me {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  twoFactorEnabled: boolean;
}

// Soit un token (connexion terminée), soit un challenge (la 2FA est activée : il faut encore le code).
export type LoginResult = { token: string } | { challenge: string };
