import { API_URL } from '@/config';
import type { Booking, LoginResult, Me, Property } from '@/types';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

interface Collection<T> {
  member?: T[];
  'hydra:member'?: T[];
}

function members<T>(data: Collection<T>): T[] {
  return data.member ?? data['hydra:member'] ?? [];
}

function extractMessage(data: unknown, status: number): string {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>;
    for (const key of ['detail', 'hydra:description', 'error', 'message', 'description']) {
      if (typeof d[key] === 'string' && d[key]) {
        return d[key] as string;
      }
    }
  }

  return `Erreur ${status}`;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  // true : ressource API Platform (JSON-LD) ; false : route "maison" en JSON simple
  ld?: boolean;
}

async function request<T>(path: string, { method = 'GET', body, token, ld = true }: RequestOptions = {}): Promise<T> {
  const mime = ld ? 'application/ld+json' : 'application/json';
  const headers: Record<string, string> = { Accept: mime };

  if (body !== undefined) headers['Content-Type'] = mime;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifie le Wi-Fi et EXPO_PUBLIC_API_URL.', 0);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(extractMessage(data, response.status), response.status);
  }

  return data as T;
}

// "/api/properties/5" -> 5
export function idFromIri(iri: string): number {
  return Number(iri.split('/').pop());
}

// ---------- Annonces (public) ----------

export async function getProperties(): Promise<Property[]> {
  return members(await request<Collection<Property>>('/properties'));
}

export function getProperty(id: number): Promise<Property> {
  return request<Property>(`/properties/${id}`);
}

// ---------- Authentification ----------

async function toLoginResult(data: { token?: string; twoFactorRequired?: boolean; challenge?: string }): Promise<LoginResult> {
  if (data.twoFactorRequired && data.challenge) return { challenge: data.challenge };
  if (data.token) return { token: data.token };

  throw new ApiError('Réponse inattendue du serveur.', 500);
}

export async function login(email: string, password: string): Promise<LoginResult> {
  try {
    const data = await request<{ token?: string; twoFactorRequired?: boolean; challenge?: string }>('/login', {
      method: 'POST',
      body: { email, password },
      ld: false,
    });

    return toLoginResult(data);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      throw new ApiError('Email ou mot de passe incorrect.', 401);
    }
    if (e instanceof ApiError && e.status === 429) {
      throw new ApiError('Trop de tentatives. Réessaie dans quelques minutes.', 429);
    }
    throw e;
  }
}

export interface RegisterInput {
  email: string;
  firstName: string;
  lastName: string;
  plainPassword: string;
  accountType: 'traveler' | 'host';
}

export async function register(input: RegisterInput): Promise<void> {
  await request('/users', { method: 'POST', body: input });
}

export async function verifyTwoFactor(challenge: string, code: string): Promise<string> {
  const data = await request<{ token: string }>('/2fa/verify', {
    method: 'POST',
    body: { challenge, code },
    ld: false,
  });

  return data.token;
}

export function getMe(token: string): Promise<Me> {
  return request<Me>('/me', { token, ld: false });
}

// Devenir hôte : le serveur renvoie un nouveau token (les rôles sont écrits dans le JWT).
export async function becomeHost(token: string): Promise<string> {
  const data = await request<{ token: string }>('/me/become-host', { method: 'POST', token, ld: false });

  return data.token;
}

// ---------- 2FA ----------

export function setupTwoFactor(token: string): Promise<{ otpauthUri: string; secret: string }> {
  return request('/2fa/setup', { method: 'POST', token, ld: false });
}

// Renvoie les codes de secours : à afficher une seule fois.
export async function enableTwoFactor(token: string, code: string): Promise<string[]> {
  const data = await request<{ backupCodes: string[] }>('/2fa/enable', {
    method: 'POST',
    token,
    body: { code },
    ld: false,
  });

  return data.backupCodes;
}

export async function disableTwoFactor(token: string, password: string, code: string): Promise<void> {
  await request('/2fa/disable', { method: 'POST', token, body: { password, code }, ld: false });
}

// ---------- Réservations ----------

// Mes réservations en tant que voyageur
export async function getBookings(token: string): Promise<Booking[]> {
  return members(await request<Collection<Booking>>('/bookings', { token }));
}

// Réservations reçues sur mes annonces (hôte)
export async function getHostBookings(token: string): Promise<Booking[]> {
  return members(await request<Collection<Booking>>('/host/bookings', { token }));
}

export interface BookingInput {
  propertyId: number;
  startDate: string; // AAAA-MM-JJ
  endDate: string;
}

export function createBooking(token: string, input: BookingInput): Promise<Booking> {
  return request<Booking>('/bookings', {
    method: 'POST',
    token,
    body: {
      property: `/api/properties/${input.propertyId}`,
      startDate: input.startDate,
      endDate: input.endDate,
    },
  });
}

export async function cancelBooking(token: string, id: number): Promise<void> {
  await request(`/bookings/${id}`, { method: 'DELETE', token });
}
