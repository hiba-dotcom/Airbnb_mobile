// Dates "calendaires" (sans heure) : on évite toISOString(), qui décale d'un jour selon le fuseau horaire.

export function toISODate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);

  return copy;
}

export function startOfToday(): Date {
  const now = new Date();

  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function countNights(start: Date, end: Date): number {
  const a = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const b = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  return Math.round((b - a) / 86_400_000);
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

// "2026-12-20T00:00:00+00:00" -> "20/12/2026"
export function formatApiDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');

  return `${day}/${month}/${year}`;
}

// "2026-12-20T..." -> "2026-12-20" (comparable avec toISODate)
export function apiDateKey(value: string): string {
  return value.slice(0, 10);
}
